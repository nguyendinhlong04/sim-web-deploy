// Một đường đi dùng cho phim, cho máy quay sang bộ phận khác và cho chữ (chủ dự án 23/12: "tua nhanh sau đó chậm dần rồi dừng ở điểm đích"): vọt lên ngay, nhanh nhất ở khoảng một
// phần ba thời gian đầu, rồi chậm dần tới khi dừng hẳn — đúng giờ, đúng chỗ, không rê mãi như lò xo. Đang có đà thì nối liền đà đó.

/** Đuôi dài hay ngắn: quãng còn lại giảm theo (1 − thời gian)^TAIL. */
const TAIL = 3.4;

export type Glide = {
  /** Đi hết bao lâu (giây). */
  time: number;
  /** Sau `t` giây thì ở đâu, đang nhanh cỡ nào. */
  at: (t: number) => number;
  speed: (t: number) => number;
};

/** Từ `from` tới `to` trong `time` giây, đang có đà `speed`. Đà quá lớn thì tới sớm hơn chứ không vượt quá đích. */
export function glide(from: number, to: number, speed: number, time: number): Glide {
  const d = from - to;
  const push = d ? -speed / d : 0;
  const T = push > 0 ? Math.min(time, TAIL / push) : time;
  const a = TAIL - push * T;
  return {
    time: T,
    at: (t) => (t >= T ? to : to + d * (1 + (a * t) / T) * (1 - t / T) ** TAIL),
    speed: (t) => {
      const u = T ? 1 - t / T : 0;
      return u <= 0 ? 0 : (d / T) * u ** (TAIL - 1) * (a * u - TAIL * (1 + (a * t) / T));
    },
  };
}
