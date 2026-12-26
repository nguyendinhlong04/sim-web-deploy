// Nhịp của phim. Trên trục kịch bản (vh) có quãng máy quay bay nửa vòng, có quãng máy chỉ trôi nhẹ: đi theo vh thì lúc vụt qua, lúc đứng ì, và vuốt
// xuôi hay ngược ra hai nhịp khác nhau. `gaugeOf` đổi trục đó sang QUÃNG MẮT THẤY — 1 đơn vị = một thay đổi cỡ máy xoay 60 độ — để phim nhanh rồi
// chậm dần đều cho mắt, chuyện nhiều thì đi lâu hơn. Thuần phép tính.
import { sample, SCALED, STEP, type Film, type Pose, type Timeline } from './script';

/** Đổi bấy nhiêu thì tính là một đơn vị (góc: độ; `w`, `h`: phóng to e^0,55 lần). Con số không có ở đây thì mắt không thấy. */
const UNIT: Partial<Record<keyof Pose, number>> = {
  lyaw: 60,
  dyaw: 60,
  ury: 60,
  urx: 60,
  urz: 60,
  ltilt: 60,
  pitch: 24,
  w: 0.55,
  h: 0.55,
  x: 0.8,
  y: 0.8,
  z: 0.8,
  lx: 0.7,
  ly: 0.7,
  lz: 0.7,
  ux: 0.7,
  uy: 0.7,
  uz: 0.7,
  dx: 0.7,
  dz: 5,
  lift: 80,
  free: 1.4,
  plug: 260,
  llan: 260,
  dlan: 260,
  hour: 12,
  lamp: 1.6,
  ok: 1.6,
  sig: 1.6,
  bat: 0.5,
  bars: 3,
  signal: 1.4,
  room: 1.2,
  crowd: 1.2,
  wave: 2,
  reach: 4,
  ruler: 1.4,
  tag: 2,
  phone: 1.2,
  show: 0.5,
  dial: 1.6,
  fill: 14,
  mark: 2,
};
const SEEN = Object.keys(UNIT) as (keyof Pose)[];
/** Đang ẩn thì đổi cũng không thấy: tư thế cầm tay của DOCK lúc còn nằm trong đế, hình trên điện thoại chưa đưa vào, số vạch của vòng chưa hiện. */
const VEIL: Partial<Record<keyof Pose, keyof Pose>> = {
  ux: 'free',
  uy: 'free',
  uz: 'free',
  urx: 'free',
  ury: 'free',
  urz: 'free',
  show: 'phone',
  fill: 'dial',
};
/** Quãng không có gì đổi vẫn tính một chút, để đi qua chứ không nhảy qua. */
const IDLE = 0.004;
/** Nhịp đổi từ từ: san đều trong bấy nhiêu vh mỗi bên. Hẹp quá thì phim vụt qua quãng lặng rồi máy bật xoay ngay trong một khung hình. */
const BLEND = 18;

export type Gauge = {
  /** vh → quãng mắt thấy. */
  of: (s: number) => number;
  /** Quãng mắt thấy → vh. */
  at: (q: number) => number;
};

export function gaugeOf(film: Film, line: Timeline): Gauge {
  const n = Math.ceil(line.length);
  const parts = line.starts[film.close] + film.stops[0];
  const end = line.starts[film.close] + film.stops[film.stops.length - 1];
  const was: Pose = sample(line, 0, { ...film.start });
  const now: Pose = { ...was };
  const rate = Array.from({ length: n }, (_, i) => {
    Object.assign(was, now);
    sample(line, i + 1, now);
    // "Cận cảnh": máy tự quay sang từng bộ phận, chỗ này chỉ là quãng nối.
    if (i >= parts && i < end) return 1 / STEP;
    let sum = 0;
    for (const k of SEEN) {
      const d = SCALED.has(k) ? Math.log(now[k] / was[k]) : now[k] - was[k];
      const veil = VEIL[k];
      sum += ((d / UNIT[k]!) * (veil ? now[veil] : 1)) ** 2;
    }
    return Math.max(Math.sqrt(sum), IDLE);
  });
  const total = new Float64Array(n + 1);
  for (let i = 0; i < n; i++) {
    const near = rate.slice(Math.max(i - BLEND, 0), i + BLEND + 1);
    total[i + 1] = total[i] + near.reduce((a, b) => a + b, 0) / near.length;
  }
  return {
    of(s) {
      const i = Math.min(Math.max(Math.floor(s), 0), n - 1);
      return total[i] + (total[i + 1] - total[i]) * (Math.min(Math.max(s, 0), n) - i);
    },
    at(q) {
      let lo = 0;
      let hi = n - 1;
      while (lo < hi) {
        const mid = (lo + hi + 1) >> 1;
        if (total[mid] <= q) lo = mid;
        else hi = mid - 1;
      }
      return Math.min(Math.max(lo + (q - total[lo]) / (total[lo + 1] - total[lo]), 0), n);
    },
  };
}
