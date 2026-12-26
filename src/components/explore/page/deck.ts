// Vuốt một lần, đi trọn một đoạn (chủ dự án 23/12). Trang không cuộn: các đoạn chữ xếp chồng dưới hình, chữ bám theo ngón tay, buông tay thì trượt tới
// chỗ; phim ở trên tự chạy tới điểm dừng (`follow.ts`), bắt đầu ngay khi biết khách muốn sang đoạn nào — không đợi buông tay.
//
// Chữ trượt bằng hoạt ảnh của trình duyệt (`animate`), không phải mã của trang đặt lại từng khung: đủ 60 hình mỗi giây cả khi máy đang tiết kiệm pin
// (`beat.ts`) hay đang bận vẽ. Tính theo công thức (`glide.ts`) nên lúc nào cũng biết chữ ở đâu; khách vuốt tiếp giữa chừng thì đi tiếp từ đó.
import { glide, type Glide } from '../glide';
import type { Film, Stop } from '../script';
import { choose, haltsOf, NUDGE, speedOf, type Halt } from '../swipe';
import type { Guide } from './guide';

/** Phần trên cùng của trang không cho đoạn giá đẩy hình lên quá: thanh trạng thái + nút đóng (px). */
const HEAD = 56;
/** Chữ trượt tới chỗ trong bấy nhiêu giây. */
const SLIDE = 0.62;
/** Chuột lăn / bàn di: im bấy lâu (ms) mới tính là một lần vuốt mới. */
const WHEEL_REST = 140;

export type Deck = Guide & {
  /**
   * Ngón tay bắt đầu kéo dọc: chạm xuống lúc `since`, tới giờ đã đi `lead` px (dương = lên, đi tới); kéo thêm được `d` px; nhấc tay. Giờ là của thao
   * tác (`timeStamp`), không phải lúc trang xử lý: máy đang bận thì mấy lần báo dồn vào một lúc.
   */
  grab: (since: number, lead: number, now: number) => void;
  drag: (d: number, now: number) => void;
  drop: (now: number) => void;
};

export function createDeck(
  root: HTMLElement,
  articles: readonly HTMLElement[],
  film: Film,
  stops: readonly Stop[],
  top: number,
  onMove: () => void,
  signal: AbortSignal,
): Deck {
  const hold = root.querySelector<HTMLElement>('#hold')!;
  const texts = articles.map((a) => a.firstElementChild as HTMLElement);
  const last = texts.length - 1;
  const closeAt = stops.findIndex((x) => x.scene === film.close);
  let halts: Halt[] = [];
  let base: number[] = [];
  let tall: number[] = [];
  let room = 0;
  /** Trang đang ở (hoặc đang tới) chỗ dừng thứ mấy; đang kéo thì `ahead` = buông tay lúc này sẽ tới chỗ nào. */
  let at = 0;
  let ahead = 0;
  /** Chữ đã trượt bao nhiêu px; đang trượt thì tính từ `run`. */
  let x = 0;
  let run: { path: Glide; clock: Animation; all: Animation[] } | null = null;
  /** Đang kéo: chữ ở đâu lúc bắt đầu bám theo tay, tay đã đi bao nhiêu px trước đó, vết kéo tính từ lúc chạm. */
  let grip: { x: number; lead: number; trail: [number, number][] } | null = null;
  /** `show`: vị trí bất kỳ, giữ tới khi khách vuốt. */
  let fixed: number | null = null;

  const clamp = (i: number) => Math.min(Math.max(i, 0), halts.length - 1);
  root.classList.add('deck');

  /** Đoạn chữ `i` nằm lệch chỗ của nó bao nhiêu px, đậm nhạt ra sao: đoạn cũ chìm vào hình, đoạn mới hiện dần từ dưới lên. */
  function look(i: number, x: number): Keyframe {
    const y = base[i] - x;
    const over = i === last ? Infinity : Math.max(tall[i] - room, 0);
    const out = Math.max(y, -y - over, 0) / room;
    return {
      transform: `translate3d(0,${y.toFixed(2)}px,0)`,
      opacity: Math.min(Math.max(1.12 - out * 1.5, 0), 1).toFixed(3),
    };
  }
  const lifted = (x: number): Keyframe => ({
    transform: `translate3d(0,${Math.min(base[last] - x, 0).toFixed(2)}px,0)`,
  });
  /** Trên đường từ `a` tới `b` có thấy đoạn chữ `i` không. */
  const seen = (i: number, a: number, b: number) =>
    base[i] - Math.max(a, b) < room &&
    (i === last || base[i] - Math.min(a, b) > -room - Math.max(tall[i] - room, 0));

  function draw() {
    texts.forEach((el, i) => {
      const on = seen(i, x, x);
      el.classList.toggle('on', on);
      if (on) Object.assign(el.style, look(i, x));
    });
    Object.assign(hold.style, lifted(x));
  }
  /** Chữ đang ở đâu, nhanh cỡ nào; đang trượt thì dừng lại đó. */
  function halt(): number {
    if (!run) return 0;
    const t = Number(run.clock.currentTime ?? 0) / 1000;
    const speed = run.path.speed(t);
    x = run.path.at(t);
    for (const a of run.all) a.cancel();
    run = null;
    draw();
    return speed;
  }
  function slide(to: number, speed: number) {
    halt();
    if (Math.abs(to - x) < 0.5) {
      x = to;
      draw();
      return;
    }
    const from = x;
    const path = glide(from, to, speed, SLIDE);
    const steps = Math.ceil(path.time * 60);
    const track = Array.from({ length: steps + 1 }, (_, i) => path.at((i / steps) * path.time));
    const timing = { duration: path.time * 1000 };
    x = to;
    draw();
    const all = texts.flatMap((el, i) => {
      if (!seen(i, from, to)) return [];
      // Hoạt ảnh vừa hết là trình duyệt trở về kiểu đặt sẵn: đặt luôn kiểu ở đích, không thì đoạn cũ loé lên một khung.
      Object.assign(el.style, look(i, to));
      el.classList.add('on');
      return el.animate(
        track.map((x) => look(i, x)),
        timing,
      );
    });
    if (Math.max(from, to) > base[last]) all.push(hold.animate(track.map(lifted), timing));
    const mine = { path, clock: all[0], all };
    run = mine;
    all[0].onfinish = () => {
      if (run !== mine) return;
      run = null;
      draw();
    };
  }

  function go(to: number, speed = 0) {
    fixed = null;
    at = ahead = clamp(to);
    slide(halts[at].x, speed || halt());
    onMove();
  }

  /** Tay kéo thêm được `d` px: chữ bám theo; đủ xa để sang đoạn khác thì phim chạy luôn. */
  function pull(d: number, now: number) {
    if (!grip) return;
    const all = grip.lead + d;
    grip.trail.push([now, all]);
    x = Math.min(Math.max(grip.x + d, halts[clamp(at - 1)].x), halts[clamp(at + 1)].x);
    draw();
    const next = Math.abs(all) > NUDGE ? clamp(at + Math.sign(all)) : at;
    if (next === ahead) return;
    fixed = null;
    ahead = next;
    onMove();
  }

  // Bàn phím, chuột, bàn di (iPad, Android gắn chuột, xem trên máy tính).
  let wheeled = 0;
  let spun = 0;
  root.addEventListener(
    'wheel',
    (e) => {
      const push = Math.abs(e.deltaY);
      const anew = e.timeStamp - wheeled > WHEEL_REST || push > spun * 1.8 + 12;
      wheeled = e.timeStamp;
      spun = push;
      if (anew && push > 3) go(at + Math.sign(e.deltaY));
    },
    { signal, passive: true },
  );
  window.addEventListener(
    'keydown',
    (e) => {
      if (['ArrowDown', 'PageDown'].includes(e.key)) go(at + 1);
      else if (['ArrowUp', 'PageUp'].includes(e.key)) go(at - 1);
    },
    { signal },
  );

  return {
    measure(h) {
      const { stop } = halts[at] ?? { stop: 0 };
      room = Math.max(root.clientHeight - h, 1);
      tall = texts.map((el) => el.offsetHeight);
      ({ halts, base } = haltsOf(stops, { room, texts: tall, lift: h - top - HEAD }));
      if (grip) return;
      if (halts[at]?.stop !== stop) at = ahead = halts.findIndex((x) => x.stop === stop);
      halt();
      x = halts[at].x;
      draw();
    },
    goal: () => fixed ?? halts[ahead].s,
    show(scene, s) {
      const mine = stops.map((x, i) => [x.scene === scene ? Math.abs(x.s - s) : Infinity, i]);
      const [, near] = mine.reduce((a, b) => (b[0] < a[0] ? b : a));
      at = ahead = halts.findLastIndex((x) => x.stop === near);
      fixed = s;
      halt();
      x = halts[at].x;
      draw();
    },
    focus(part) {
      go(halts.findLastIndex((x) => x.stop === closeAt + part));
    },
    grab(since, lead, now) {
      halt();
      grip = { x, lead, trail: [[since, 0]] };
      pull(0, now);
    },
    drag: pull,
    drop(now) {
      if (!grip) return;
      const { trail } = grip;
      grip = null;
      const speed = speedOf(trail, now);
      go(at + choose(trail[trail.length - 1][1], speed), speed);
    },
  };
}
