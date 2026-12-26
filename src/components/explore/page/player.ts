// Trình phát trang Khám phá: khách vuốt → điểm dừng trong kịch bản (`deck.ts`) → phim chạy tới đó (`follow.ts`) → khung hình 3D + nhãn đi theo máy. Chạy
// trong khung hiển thị của app (DOM component), không gọi mạng. Chỉ vẽ khi có gì đó đổi.
//
// (23/12/2026, chủ dự án: "cuộn chưa mượt") Khung hình suy từ MỘT con số — phim đang ở đâu — nên máy, viền sáng, nút và lời luôn khớp nhau. Mọi
// shader, hình, khối dựng sẵn lúc còn lớp chờ (`stage.warm`); lúc phim chạy không vẽ lại hình nào, không đọc lại bố cục, trang đổi sáng / tối bằng
// độ mờ của một lớp phủ (trình duyệt không phải tô lại chữ từng khung).
import * as THREE from 'three';

import type { ExploreCopy } from '../copy/types';
import { createFollow } from '../follow';
import { FILMS, stopsOf, tracksOf, type Device, type Pose, type SceneId } from '../script';
import { fill } from '../text';
import { playDock, playL13, type Actor, type Moment } from './actors';
import { createBeat, createClock, createStride, detach, isHalved, sampleGaps } from './beat';
import { createDeck, type Deck } from './deck';
import { SPILL } from './edge';
import type { Guide } from './guide';
import logo from './scene/logo.json';
import { createStage } from './scene/stage';
import { createScroll } from './scroll';
import { loadFonts, typeOf } from './type';

/** Nền chữ và bầu trời đang sáng hay tối — app đổi màu thanh trạng thái, nút đóng, thanh giá theo. */
export type Tone = { ground: 'day' | 'night'; sky: 'day' | 'night' };

export type PlayerOptions = {
  root: HTMLElement;
  device: Device;
  lang: string;
  copy: ExploreCopy;
  /** Phần trên cùng nằm dưới thanh trạng thái (px). */
  top: number;
  /** Giảm chuyển động hoặc trình đọc màn hình: trang cuộn tự do, mỗi đoạn chữ một hình đứng yên. */
  still: boolean;
  /** Mật độ điểm ảnh tối đa để bắt đầu (máy chậm thì tự giảm). */
  density: number;
  /** 0 giờ UTC của ngày hôm nay ở Tokyo. */
  today: number;
  /** Mở thẳng tới vị trí này của kịch bản: 5.2 = 20% của đoạn thứ sáu (chụp ảnh duyệt, E2E); 0 = từ đầu. */
  at: number;
  onReady: () => void;
  onTone: (tone: Tone) => void;
  /** Khoảnh khắc "vào khớp": đèn chuyển xanh, máy nằm vào đế, điện thoại vào WiFi — app rung nhẹ một nhịp. */
  onTick: () => void;
  onScene: (id: SceneId) => void;
  /** Bộ phận đang xem ở "Cận cảnh". */
  onPart: (part: number) => void;
};

export type Player = {
  /** Đưa trang tới bộ phận này. */
  focus: (part: number) => void;
  dispose: () => void;
};

/** Các mức giảm mật độ điểm ảnh khi máy vẽ không kịp. */
const DENSITY = [1, 0.72, 0.56];
const SLOW_MS = 24;
const PROBE_FRAMES = 40;
const PROBE_MS = 1500;
/** Kéo quá bấy nhiêu px mới biết khách vuốt dọc hay xoay ngang. */
const SLOP = 7;

const { clamp } = THREE.MathUtils;
const all = <T extends HTMLElement>(root: HTMLElement, selector: string) => [
  ...root.querySelectorAll<T>(selector),
];
const one = <T extends HTMLElement>(root: HTMLElement, selector: string) => {
  const el = root.querySelector<T>(selector);
  if (!el) throw new Error(`Thiếu ${selector}`);
  return el;
};

async function loadLogo(): Promise<HTMLImageElement | null> {
  const img = new Image();
  img.src = logo.data;
  try {
    await img.decode();
    return img;
  } catch {
    return null;
  }
}

/** Hai nhịp vẽ: khung hình vừa dựng đã lên màn. Màn đang khuất thì không có nhịp vẽ → không đợi mãi. */
const painted = () =>
  new Promise<void>((done) => {
    requestAnimationFrame(() => requestAnimationFrame(() => done()));
    setTimeout(done, 1000);
  });

/** Khung hình đầu đã lên màn mới trả về; ném lỗi khi máy không có WebGL (trang hiện phần chữ). */
export async function createPlayer(o: PlayerOptions): Promise<Player> {
  const { root, device, lang, copy, still } = o;
  const film = FILMS[device];
  const line = tracksOf(film);
  const { close } = film;
  const stop = new AbortController();
  const stageEl = one(root, '#stage');
  const canvas = one<HTMLCanvasElement>(root, '#view');
  const hint = one(root, '#hint');
  const night = all(root, '.night');
  const days = all(root, '.days li');
  const articles = all(root, 'article[data-scene]');
  const tags = Object.fromEntries(all(root, '#marks [data-m]').map((el) => [el.dataset.m, el]));
  const tagDot = one(tags.lamp, 'i');
  const tagText = one(tags.lamp, 'span');

  // Chữ in trên máy và trên màn điện thoại vẽ bằng canvas: phải có phông trước khi vẽ (phông nhúng sẵn, không tải mạng).
  const apple = navigator.vendor.startsWith('Apple');
  const [mark, gaps] = await Promise.all([
    loadLogo(),
    apple && !still ? sampleGaps() : null,
    Promise.race([loadFonts(lang), new Promise((r) => setTimeout(r, 2000))]).catch(() => null),
  ]);

  // iPhone đang tiết kiệm pin (`beat.ts`): thêm nhịp vẽ + khung vẽ không đợi trang; thiếu một trong hai thì vẽ như thường.
  let clock = gaps && isHalved(gaps) ? createClock() : null;
  const own = clock && detach(canvas);
  if (clock && !own) {
    clock.close();
    clock = null;
  }
  const surface = own ?? canvas;
  const beat = createBeat(frame, clock);

  const stage = createStage(surface);
  const actor: Actor = (device === 'l13' ? playL13 : playDock)(stage, copy, typeOf(lang), mark);

  const cam = createFollow(film, line, still);
  const { now, before } = cam;
  const deck: Deck | null = still
    ? null
    : createDeck(root, articles, film, stopsOf(film, line), o.top, wake, stop.signal);
  const guide: Guide = deck ?? createScroll(root, articles, film, line, wake, stop.signal);
  const spin = { v: 0, speed: 0, home: true, held: false };
  const v = new THREE.Vector3();
  const front = new THREE.Vector3();
  const moment: Moment = {
    scene: film.scenes[0][0],
    hour: 0,
    clock: 0,
    still,
    turn: 0,
    ring: cam.ring,
    today: o.today,
  };

  let size: [number, number] = [0, 0];
  let dpr = 0;
  let cloud = now.hour * 0.045;
  let index = -1;
  let aimed = 0;
  let part = -1;
  let day = -1;
  let fresh = true;
  let hinted = false;
  let built = false;
  let opened = false;
  let resting = false;
  let last = 0;
  let lastTick = 0;
  const stride = createStride();
  let disposed = false;

  /* ---------- Đo trang ---------- */
  function measure() {
    // Đoạn chữ dài nhất hiện trọn dưới sân khấu. Không tính đoạn giá (có `--tail`) và, khi giảm chuyển động, ba ngày dùng thử xếp dọc.
    const texts = articles.map((a, i) =>
      i === articles.length - 1 || (still && film.scenes[i][0].endsWith('-trial'))
        ? 0
        : (a.firstElementChild as HTMLElement).offsetHeight,
    );
    root.style.setProperty('--text', `${Math.max(...texts)}px`);
    const w = stageEl.clientWidth;
    const h = stageEl.clientHeight;
    if (!w || !h) return;
    guide.measure(h);
    const want = Math.max(Math.min(window.devicePixelRatio || 1, o.density) * DENSITY[pace.level], 1);
    if (w !== size[0] || h !== size[1] || want !== dpr) {
      size = [w, h];
      dpr = want;
      stage.resize(w, h, want, o.top);
      fresh ||= still;
    }
  }

  const sceneAt = (s: number) => {
    let i = line.starts.length - 1;
    while (i > 0 && s < line.starts[i]) i--;
    return i;
  };

  /* ---------- Máy vẽ không kịp thì giảm độ nét ---------- */
  // Đổi độ nét làm trang khựng một nhịp → chỉ ghi nhận lúc phim chạy, đổi khi trang đứng yên. Giảm nét mà không nhanh hơn (nhịp bị khoá, không phải
  // máy yếu) → trả lại độ nét, không thử nữa.
  const pace = { level: 0, sum: 0, count: 0, before: 0, locked: false, due: false };
  function probe(ms: number, slow: boolean) {
    if (pace.locked || pace.due || (ms > 120 && !slow)) return;
    pace.sum += ms;
    if (++pace.count < PROBE_FRAMES && pace.sum < PROBE_MS) return;
    const mean = pace.sum / pace.count;
    pace.sum = pace.count = 0;
    if (pace.before && mean > pace.before * 0.86) {
      pace.level--;
      pace.locked = pace.due = true;
    } else if (mean > SLOW_MS && pace.level < DENSITY.length - 1) {
      pace.before = mean;
      pace.level++;
      pace.due = true;
    } else {
      pace.before = 0;
      if (mean < SLOW_MS) pace.locked = pace.level > 0;
    }
  }

  /* ---------- Trang sáng hay tối theo giờ ---------- */
  let veil = -1;
  let tone = '';
  function dress() {
    const { dark } = stage.state;
    if (dark !== veil) {
      veil = dark;
      for (const el of night) el.style.opacity = String(dark);
    }
    const late = now.calm < 0.5 && (moment.hour > 17.2 || moment.hour < 5.6);
    const t = `${dark > 0.5}${late}`;
    if (t === tone) return;
    tone = t;
    root.classList.toggle('dark', dark > 0.5);
    root.classList.toggle('late', late);
    document.documentElement.classList.toggle('dark', dark > 0.5);
    o.onTone({ ground: dark > 0.5 ? 'night' : 'day', sky: late ? 'night' : 'day' });
  }

  /* ---------- Nhãn đi theo máy ---------- */
  const onScreen = (at: THREE.Vector3): [number, number] => {
    v.copy(at).project(stage.camera);
    return [(v.x * 0.5 + 0.5) * size[0], (0.5 - v.y * 0.5) * (size[1] + SPILL)];
  };
  const shown = new Map<HTMLElement, string>();
  /** Đặt nhãn; mờ hẳn thì thôi, không ghi lại từng khung. */
  const put = (el: HTMLElement, opacity: number, transform: () => string) => {
    const o = clamp(opacity, 0, 1);
    const state = o ? `${o.toFixed(3)}|${transform()}` : '';
    if (shown.get(el) === state) return;
    shown.set(el, state);
    el.style.opacity = o ? o.toFixed(3) : '0';
    if (o) el.style.transform = state.slice(state.indexOf('|') + 1);
  };
  const texts = new Map<HTMLElement, string>();
  const write = (el: HTMLElement, text: string) => {
    if (texts.get(el) === text) return false;
    texts.set(el, text);
    el.textContent = text;
    return true;
  };
  let tagWidth = 0;
  let tagColor = '';
  let tagLeft = 0;

  function label(p: Pose, filled: number) {
    const { scene } = moment;
    if (actor.marks)
      for (const [m, shift] of [
        ['tall', '12px,-50%'],
        ['wide', '-50%,6px'],
        ['deep', 'calc(-100% - 8px),-20%'],
      ] as const)
        put(tags[m], (p.ruler - 0.5) * 2, () => {
          const [x, y] = onScreen(actor.marks![m]);
          // Máy màn thấp: thước ngang nằm sát mép dưới sân khấu → số đo (cao 21, cách thước 6) nhích lên cho trọn chữ.
          const top = m === 'wide' ? Math.min(y, size[1] - 27) : y;
          return `translate(${x.toFixed(1)}px,${top.toFixed(1)}px) translate(${shift})`;
        });

    // Ngày / tháng thứ mấy đứng trước vòng thời gian; số giờ đã dùng đứng dưới DOCK.
    const hours = scene === 'dock-day';
    put(tags.count, Math.min(p.count * 2 - 1, hours ? 1 : p.dial * 3 - 2), () => {
      const n = clamp(Math.ceil(filled - 0.02), 1, p.marks);
      write(
        tags.count,
        hours
          ? fill(copy.tags.hours, { n: clamp(Math.round(p.hour - 8), 1, 9) })
          : p.marks === 3
            ? fill(copy.tags.dayHour, {
                n: clamp(Math.floor(filled) + 1, 1, 3),
                h: Math.floor(moment.hour),
              })
            : fill(p.marks === 12 ? copy.tags.month : copy.tags.day, { n }),
      );
      const [x, y] = onScreen(hours ? front.set(p.ux, p.uy - 0.64, p.uz) : front);
      return `translate(${x.toFixed(1)}px,${Math.min(y, size[1] - 20).toFixed(1)}px) translate(-50%,-50%)`;
    });

    // Khách xoay máy tới mức đèn khuất đi thì nhãn cũng mờ theo.
    const tag = p.tag > 0.5 ? actor.tag(p, scene) : null;
    put(tags.lamp, tag ? Math.min(p.tag * 2 - 1, tag.face * 4 - 0.6) : 0, () => {
      if (write(tagText, tag!.text)) tagWidth = tags.lamp.offsetWidth;
      if (tag!.color !== tagColor) tagDot.style.background = tagColor = tag!.color;
      const [x, y] = onScreen(tag!.at);
      const above = tag!.place === 'above' || x + 30 + tagWidth > size[0];
      tags.lamp.classList.toggle('up', above);
      if (!above) return `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(22px,-50%)`;
      // Sát mép phải thì cả nhãn dồn vào trong màn, vạch nối vẫn chỉ đúng đèn.
      const left = Math.round(clamp(x + tagWidth + 10 - size[0], 24, Math.max(x - 10, 24)));
      if (left !== tagLeft) tags.lamp.style.setProperty('--tip', `${(tagLeft = left) - 1}px`);
      return `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-${left}px,calc(-100% - 20px))`;
    });
  }

  /* ---------- Một khung hình ---------- */
  function pose(p: Pose) {
    moment.hour = ((p.hour % 24) + 24) % 24;
    moment.turn = spin.v;
    stage.setHour(moment.hour, p.sun, p.calm);
    stage.uniforms.drift.value = cloud + p.wind;
    actor.update(p, moment);

    const x = actor.dialX(p);
    const filled = p.marks === 3 ? clamp(p.hour / 24 - film.trialDay, 0, 3) : p.fill;
    const dial = stage.uniforms.dial.value;
    dial.x = p.marks;
    dial.y = filled;
    dial.z = p.dial;
    stage.uniforms.dialAt.value.set(x, 0, p.round, 0.036);
    front.set(x, 0, p.round);

    stage.frame(p);
    dress();
    label(p, filled);

    if (p.part !== part) {
      part = p.part;
      o.onPart(part);
    }
    // Ba ngày dùng thử: ngày đang diễn ra trên sân khấu thì hiện việc của ngày đó.
    const today = clamp(Math.floor(p.hour / 24) - film.trialDay, 0, 2);
    if (today !== day) {
      day = today;
      days.forEach((el, j) =>
        j === day ? el.setAttribute('aria-current', 'step') : el.removeAttribute('aria-current'),
      );
    }
  }

  /** Rung một nhịp khi đi qua khoảnh khắc "vào khớp" (chỉ theo chiều thuận). */
  function tick(at: number) {
    const rose = (k: 'ok' | 'sig' | 'show', scene: SceneId) =>
      moment.scene === scene && before[k] < 0.5 && now[k] >= 0.5;
    const seated = (p: Pose) => p.free < 0.04 && p.lift < 3;
    if (
      at - lastTick > 500 &&
      (rose('ok', 'l13-plug') ||
        rose('sig', 'l13-signal') ||
        rose('show', 'dock-qr') ||
        (device === 'dock' && index > 1 && seated(now) && !seated(before)))
    ) {
      lastTick = at;
      o.onTick();
    }
  }

  function frame(t: number) {
    if (disposed) return;
    const ms = last ? t - last : 16;
    // Chỉ còn sóng và đèn tự chuyển động: 30 hình mỗi giây là đủ, máy đỡ nóng.
    if (resting && ms < 30) {
      beat.next(true);
      return;
    }
    const { dt, slow } = stride(ms);
    last = t;
    moment.clock += dt;

    const cut = still || fresh;
    const goal = guide.goal();
    if (goal !== aimed) {
      // Sang đoạn khác: máy quay về góc của kịch bản, "Kéo ngang để xoay máy" nhường chỗ.
      aimed = goal;
      if (!spin.held) goHome();
      if (hinted && sceneAt(goal) > 0) hideHint();
    }
    if (!cut && !resting && Math.abs(goal - cam.pos) > 0.05) probe(ms, slow);
    if (cam.step(goal, dt, { cut, opened, hurry: goal > 0, spin: spin.v })) {
      // Vừa sang bộ phận khác: máy quay luôn cả phần khách đã tự xoay.
      spin.v = spin.speed = 0;
      spin.home = !spin.held;
    }
    fresh = false;
    cloud = cut ? now.hour * 0.045 : cloud + cam.drift * 0.045;

    const i = sceneAt(cam.pos);
    if (i !== index) {
      index = i;
      moment.scene = film.scenes[i][0];
      o.onScene(moment.scene);
    }
    if (!still && opened) tick(t);
    if (!spin.held) {
      if (spin.home) spin.v *= Math.exp(-dt * 8);
      else {
        spin.v += spin.speed * dt;
        spin.speed *= Math.exp(-dt * 2.6);
      }
    }

    pose(now);
    stage.render();

    const moving =
      cam.moving || spin.held || (spin.home ? Math.abs(spin.v) > 0.05 : Math.abs(spin.speed) > 0.5);
    resting = !moving;
    if (moving || (!still && actor.lively(now))) beat.next(resting);
    else last = 0;
    if (resting && pace.due) {
      clearTimeout(calm);
      calm = setTimeout(settle, 250);
    }
  }
  /** Trang đã đứng yên: đổi độ nét nếu vừa rồi vẽ không kịp. */
  let calm: ReturnType<typeof setTimeout> | undefined;
  function settle() {
    if (disposed || !resting || !pace.due) return;
    pace.due = false;
    measure();
    wake();
  }
  function wake() {
    resting = false;
    if (built && !disposed) beat.next();
  }
  const hideHint = () => {
    hinted = false;
    hint.style.opacity = '0';
  };
  /** Về lại góc của kịch bản theo đường ngắn nhất. */
  const goHome = () => {
    spin.v -= Math.round(spin.v / 360) * 360;
    spin.home = true;
  };

  /* ---------- Vuốt dọc, kéo ngang ---------- */
  const on = (target: EventTarget, type: string, run: (e: PointerEvent) => void) =>
    target.addEventListener(type, run as EventListener, { signal: stop.signal, passive: true });
  on(window, 'resize', () => {
    measure();
    wake();
  });
  on(document, 'visibilitychange', wake);
  on(surface, 'webglcontextrestored', wake);
  // Đo lại ở nhịp vẽ sau: `measure` đổi chiều cao sân khấu ngay trong lượt báo thì trình duyệt ghi lỗi "ResizeObserver loop".
  let again = 0;
  const watch = new ResizeObserver(() => {
    cancelAnimationFrame(again);
    again = requestAnimationFrame(() => {
      measure();
      wake();
    });
  });
  watch.observe(stageEl);
  for (const a of articles) watch.observe(a.firstElementChild!);

  /** Ngón tay đang đặt trên trang: vuốt dọc thì sang đoạn khác (chạm ở đâu cũng được), kéo ngang trên hình thì xoay máy. */
  let touch: {
    id: number;
    x: number;
    y: number;
    since: number;
    at: number;
    stage: boolean;
    way: 'swipe' | 'turn' | null;
  } | null = null;
  let dragged = false;
  on(root, 'pointerdown', (e) => {
    if (e.button || !e.isPrimary) return;
    const stage = stageEl.contains(e.target as Node);
    touch = { id: e.pointerId, x: e.clientX, y: e.clientY, since: e.timeStamp, at: 0, stage, way: null };
    dragged = false;
    // Máy đang quay theo đà thì đứng lại dưới ngón tay.
    if (stage) spin.speed = 0;
  });
  const move = (e: PointerEvent) => {
    if (touch?.id !== e.pointerId) return;
    const t = performance.now();
    if (!touch.way) {
      const dx = Math.abs(e.clientX - touch.x);
      const dy = Math.abs(e.clientY - touch.y);
      if (Math.max(dx, dy) < SLOP) return;
      dragged = true;
      touch.way = dx > dy ? 'turn' : 'swipe';
      const lead = touch.y - e.clientY;
      Object.assign(touch, { x: e.clientX, y: e.clientY, at: t });
      if (touch.way === 'swipe') deck?.grab(touch.since, lead, e.timeStamp);
      else if (touch.stage) {
        spin.held = true;
        spin.home = false;
        hideHint();
      }
      return;
    }
    if (touch.way === 'swipe') {
      deck?.drag(touch.y - e.clientY, e.timeStamp);
      return;
    }
    if (!touch.stage) return;
    const turn = ((e.clientX - touch.x) / Math.min(size[0], 900)) * 300;
    spin.v += turn;
    spin.speed = clamp(turn / Math.max((t - touch.at) / 1000, 0.008), -420, 420);
    touch.x = e.clientX;
    touch.at = t;
    wake();
  };
  on(window, 'pointermove', move);
  const release = (e: PointerEvent) => {
    if (touch?.id !== e.pointerId) return;
    // Máy đang bận thì cả cú hất có khi chỉ tới trang ở lần báo này. (Xoay máy thì bỏ qua: đà quay lấy từ lần báo trước.)
    if (e.type === 'pointerup' && touch.way !== 'turn') move(e);
    const { way, at } = touch;
    touch = null;
    setTimeout(() => (dragged = false));
    if (way === 'swipe') deck?.drop(e.timeStamp);
    if (!spin.held) return;
    spin.held = false;
    if (performance.now() - at > 90) spin.speed = 0;
    // "Cận cảnh": buông tay thì máy quay về bộ phận đang nói tới — hình không rời lời.
    if (index === close) goHome();
    wake();
  };
  on(window, 'pointerup', release);
  on(window, 'pointercancel', release);
  // Vuốt bắt đầu trên một nút thì không tính là bấm nút đó.
  window.addEventListener('click', (e) => dragged && (e.stopPropagation(), e.preventDefault()), {
    signal: stop.signal,
    capture: true,
  });

  measure();
  root.classList.add('ready');
  // Dựng sẵn mọi thứ của cả trang, rồi mới tới khung hình đầu.
  pose(now);
  await stage.warm(actor.maps);
  built = true;
  frame(performance.now());
  // Lệnh vẽ chạy ở tiến trình đồ hoạ, xong sau mã này tới cả giây. Đọc lại một điểm ảnh = đợi nó vẽ xong → app bỏ lớp chờ đúng lúc có hình,
  // bình minh cũng bắt đầu từ đó.
  const gl = stage.renderer.getContext();
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(4));
  await painted();
  if (o.at) {
    // Sau khung hình đầu: cuộn sớm hơn thì WebKit đưa trang về đầu khi khung hiển thị vừa lên.
    const i = clamp(Math.floor(o.at), 0, film.scenes.length - 1);
    guide.show(i, line.starts[i] + (o.at - i) * film.scenes[i][1]);
    cam.wakeUp();
    fresh = true;
    wake();
    await painted();
  }
  opened = true;
  last = 0;
  wake();
  if (sceneAt(guide.goal()) === 0) {
    hinted = true;
    hint.style.opacity = '1';
  }
  o.onReady();

  return {
    focus(i) {
      goHome();
      guide.focus(i);
      wake();
    },
    dispose() {
      disposed = true;
      stop.abort();
      watch.disconnect();
      clearTimeout(calm);
      cancelAnimationFrame(again);
      beat.stop();
      stage.renderer.dispose();
      stage.renderer.forceContextLoss();
      document.documentElement.classList.remove('dark');
    },
  };
}
