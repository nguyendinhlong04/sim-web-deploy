// Người chiếu phim: đích vào, khung hình ra. Thuần phép tính (không WebGL, không DOM) nên thử được mọi kiểu vuốt trong test.
//
// (23/12/2026, chủ dự án: "mỗi lần vuốt thì nội dung tua nhanh sau đó chậm dần rồi dừng ở điểm đích") Khách chỉ chọn ĐÍCH — điểm dừng nào của kịch bản
// (`swipe.ts`); phim tự chạy tới đó theo nhịp riêng, không phụ thuộc vuốt dài hay ngắn, nhanh hay chậm:
// - Cả trang: chạy dọc kịch bản, nhanh rồi chậm dần, đo bằng quãng mắt thấy (`pace.ts`). Đang chạy mà đổi đích thì đi tiếp từ đó, giữ nguyên đà.
// - "Cận cảnh": máy tự quay hẳn sang bộ phận được chọn, không lướt qua các bộ phận ở giữa. Lúc trang đứng yên, máy, viền sáng, nút và lời luôn
//   là của cùng một bộ phận.
import { glide, type Glide } from './glide';
import { gaugeOf } from './pace';
import { POSE_KEYS, sample, SCALED, STEP, STEPPED, type Film, type Pose, type Timeline } from './script';

/** Phim chạy tới đích mất bao lâu (giây): căn bậc hai của quãng mắt thấy nhân `PLAY` — chuyện nhiều gấp bốn thì lâu gấp đôi. */
const PLAY = 0.9;
const SHORTEST = 1;
const LONGEST = 2.8;
/** Vuốt ngược là xem lại: chạy nhanh hơn một chút. */
const REWIND = 0.9;
/** Quay sang bộ phận khác mất bao lâu (giây): ít nhất bấy nhiêu, xoay nửa vòng thì thêm. */
const TURN = 0.75;
const TURN_MORE = 0.45;
/**
 * Đang xoay nhanh (độ/giây) thì máy quay lùi ra, xa nhất gấp 1 + `PULL` — thấy cả máy đang xoay, không phải một mảng thân máy trống. Lùi ra theo nhịp
 * riêng (`EASE`, 1/giây): khách đổi ý giữa chừng, máy xoay ngược lại thì khung hình không phập phồng; quay tới nơi là vừa tiến vào xong.
 */
const FAST = 300;
const PULL = 1;
const EASE = 9;
/** Viền sáng tắt ở chỗ cũ trong bấy nhiêu giây; máy đi được bấy nhiêu phần quãng quay thì bắt đầu sáng ở chỗ mới. */
const DIM = 0.12;
const LIT = 0.6;
/** Mở trang: trời sáng dần, máy quay ra trước. */
const DAWN = 1.7;
/**
 * Trời trôi nhanh nhất bao nhiêu giờ một giây. Lúc cả trang đang đổi từ sáng sang tối hoặc ngược lại (`setHour` ở `stage.ts`) thì chậm hẳn: khách thấy
 * trời sáng dần, tối dần chứ không thấy màn hình chớp. `calm` đổi hết cũng mất ít nhất `FADE` giây.
 */
const HOURS = 30;
const DUSKY = 3.2;
const FADE = 0.3;
const dusky = (h: number) => (h > 3.8 && h < 4.8) || (h > 18.2 && h < 18.95);

type Key = keyof Pose;
/** Đi êm khi đổi bộ phận. Trời có nhịp riêng (`HOURS`), viền sáng có `ring`. */
const SMOOTH = POSE_KEYS.filter((n) => !STEPPED.has(n) && n !== 'hour' && n !== 'mark');
/** Góc quay tròn: 350° và −10° là một. */
const ROUND: ReadonlySet<Key> = new Set(['lyaw', 'dyaw', 'ury']);
const ANGLES: ReadonlySet<Key> = new Set([...ROUND, 'ltilt', 'urx']);

/**
 * Khung hình khi phim đi tới `s`, đích là `goal`. Trong "Cận cảnh": tư thế của bộ phận gần đích nhất — khách chọn bộ phận nào là lời, nút và máy sang đó
 * ngay.
 */
function aim({ close, stops }: Film, line: Timeline, s: number, goal: number, out: Pose): Pose {
  const start = line.starts[close];
  const last = stops.length - 1;
  if (s <= start + stops[0] || s >= start + stops[last]) return sample(line, s, out);
  const j = Math.round((goal - start - stops[0]) / STEP);
  return sample(line, start + stops[Math.min(Math.max(j, 0), last)], out);
}

export type StepOptions = {
  /** Tới thẳng, không chạy phim: khung hình đầu, giảm chuyển động. */
  cut: boolean;
  /** Khung hình đầu đã lên màn → bình minh bắt đầu chạy. */
  opened: boolean;
  /** Khách vuốt ngay lúc trang vừa mở → bình minh nhường chỗ nhanh hơn. */
  hurry: boolean;
  /** Khách đang tự xoay máy bao nhiêu độ. */
  spin: number;
};

export function createFollow(film: Film, line: Timeline, awake: boolean) {
  const next: Pose = { ...film.start };
  const was: Pose = { ...next };
  const now: Pose = awake ? { ...film.start } : { ...film.start, ...film.dawn };
  const before: Pose = { ...now };
  const dawn: Pose = { ...now };
  let opening = awake ? 1 : 0;
  /** Đang chạy tới `target` theo đường `path` (quãng mắt thấy), đã đi `gone` giây. */
  const gauge = gaugeOf(film, line);
  let target = 0;
  let path = glide(0, 0, 0, 0);
  let gone = 0;
  let part = -1;
  /** Đang quay sang bộ phận khác: đã đi `turn` trên `turns` giây; mỗi con số còn cách đích bao xa, tắt dần theo đường của nó. */
  let turn = 0;
  let turns = 0;
  let live: [Key, Glide][] = [];
  let pull = 0;
  /** Viền sáng của bộ phận vừa rời: còn sáng bao nhiêu lúc bắt đầu quay. */
  let old = 0;
  let glow = 0;

  const me = {
    now,
    before,
    /** Phim đang ở đâu trong kịch bản (vh). */
    pos: 0,
    /** Trời vừa trôi bao nhiêu giờ (không tính lúc lùi nguyên ngày). */
    drift: 0,
    moving: false,
    /** Viền sáng đang ở bộ phận nào, sáng bao nhiêu. */
    ring: { part: 0, mark: 0 },
    step,
    wakeUp,
  };

  /** Nửa sau quãng quay thì tiến vào dần. */
  const inward = () => {
    const u = Math.min(Math.max((turn / turns - 0.5) / 0.5, 0), 1);
    return 1 - u * u * (3 - 2 * u);
  };

  /** Trời trôi về phía `due` (giờ, tính từ lúc này) trong `dt` giây được bao nhiêu. */
  function drift(due: number, dt: number) {
    let gone = 0;
    // Chia nhỏ khung hình để không nhảy qua mất quãng phải chậm lại.
    for (let k = 0; k < 5; k++) {
      const h = (((now.hour + gone) % 24) + 24) % 24;
      const most = ((dusky(h) && now.calm < 0.95 ? DUSKY : HOURS) * dt) / 5;
      gone += Math.min(Math.max(due - gone, -most), most);
    }
    return gone;
  }

  /** Bộ phận vừa đổi từ `was` sang `next`: đứng nguyên chỗ hiện tại, đi nốt quãng chênh, giữ nguyên đà. */
  function depart(spin: number) {
    const turning = turn < turns;
    pull = turning ? pull * inward() : 0;
    const under = new Map(turning ? live : []);
    let widest = 0;
    const gaps: [Key, number, number][] = [];
    for (const n of SMOOTH) {
      const way = under.get(n);
      let d = way ? way.at(turn) : 0;
      d += SCALED.has(n) ? Math.log(was[n] / next[n]) : was[n] - next[n];
      if (n === 'lyaw' || n === 'ury') d += spin;
      if (ROUND.has(n)) d -= Math.round(d / 360) * 360;
      if (ANGLES.has(n)) widest = Math.max(widest, Math.abs(d));
      const speed = way ? way.speed(turn) : 0;
      if (d || speed) gaps.push([n, d, speed]);
    }
    turn = 0;
    turns = TURN + TURN_MORE * Math.min(widest / 170, 1);
    live = gaps.map(([n, d, speed]) => [n, glide(d, 0, speed, turns)]);
    old = me.ring.part;
    glow = me.ring.mark;
  }

  /** Đích vừa đổi: đi tiếp từ chỗ đang chạy, giữ nguyên đà. */
  function set(goal: number) {
    const from = path.at(gone);
    const to = gauge.of(goal);
    const time = PLAY * Math.sqrt(Math.abs(to - from)) * (to < from ? REWIND : 1);
    path = glide(from, to, path.speed(gone), Math.min(Math.max(time, SHORTEST), LONGEST));
    target = goal;
    gone = 0;
  }

  /** Đi một nhịp `dt` giây tới đích `goal` (vh). Trả về true khi vừa đổi bộ phận: phần khách tự xoay đã được tính vào quãng quay, bên gọi đưa về 0. */
  function step(goal: number, dt: number, o: StepOptions): boolean {
    if (goal !== target) set(goal);
    gone = o.cut ? path.time : gone + dt;
    if (o.cut) turn = turns = 0;
    me.pos = gone >= path.time ? goal : gauge.at(path.at(gone));

    Object.assign(was, next);
    aim(film, line, me.pos, goal, next);
    const turned = part >= 0 && next.part !== part && !o.cut;
    if (turned) depart(o.spin);
    part = next.part;

    Object.assign(before, now);
    if (opening < 1) {
      if (o.opened) opening = Math.min(opening + dt / DAWN + (o.hurry ? dt * 3 : 0), 1);
      const e = 1 - (1 - opening) ** 3;
      for (const n of POSE_KEYS) now[n] = STEPPED.has(n) ? next[n] : dawn[n] + (next[n] - dawn[n]) * e;
      me.drift = now.hour - before.hour;
    } else {
      let { hour } = now;
      const away = next.hour - hour;
      // Nhảy xa thì trời đi đường ngắn nhất: lệch nguyên ngày không ai thấy.
      if (Math.abs(away) > 13) hour += Math.round(away / 24) * 24;
      const due = next.hour - hour;
      me.drift = o.cut ? due : drift(due, dt);
      Object.assign(now, next);
      now.hour = hour + me.drift;
      if (!o.cut) now.calm = Math.min(Math.max(now.calm, before.calm - dt / FADE), before.calm + dt / FADE);
    }

    me.ring.part = now.part;
    me.ring.mark = now.mark;
    if (turn < turns) {
      turn = Math.min(turn + dt, turns);
      let whirl = 0;
      for (const [n, way] of live) {
        const x = way.at(turn);
        now[n] = SCALED.has(n) ? now[n] * Math.exp(x) : now[n] + x;
        if (ANGLES.has(n)) whirl = Math.max(whirl, Math.abs(way.speed(turn)));
      }
      const u = Math.min(whirl / FAST, 1);
      pull += (PULL * u * u * (3 - 2 * u) - pull) * (1 - Math.exp(-EASE * dt));
      const back = 1 + pull * inward();
      now.w *= back;
      now.h *= back;
      if (turn < DIM && glow > 0) {
        me.ring.part = old;
        me.ring.mark = glow * (1 - turn / DIM);
      } else me.ring.mark *= Math.max(turn / turns - LIT, 0) / (1 - LIT);
    }
    me.moving =
      me.pos !== goal ||
      (opening < 1 && o.opened) ||
      turn < turns ||
      Math.abs(next.hour - now.hour) > 1e-3 ||
      Math.abs(next.calm - now.calm) > 1e-3;
    return turned;
  }

  /** Bỏ qua bình minh. */
  function wakeUp() {
    opening = 1;
  }

  return me;
}
