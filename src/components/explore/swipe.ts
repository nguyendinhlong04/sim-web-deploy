// Khách vuốt → trang dừng ở đâu, chữ trượt tới đó ra sao. Thuần phép tính; phần chạm vào màn hình ở `page/deck.ts`.
//
// (23/12/2026, chủ dự án: "khi người dùng vuốt không hết tiến trình nó sẽ bị ngắt quãng nội dung dẫn tới không đẹp") Buông tay ở đâu trang cũng đi
// tiếp tới một điểm dừng, không bao giờ đứng giữa hai đoạn. Mỗi lần vuốt đi đúng một điểm dừng, vuốt dài mấy cũng không nhảy qua đoạn nào.

/** Vuốt chậm: kéo quá bấy nhiêu px thì sang đoạn kế, chưa tới thì về chỗ cũ (chạm lỡ tay). */
export const NUDGE = 24;
/** Hất nhanh hơn bấy nhiêu px mỗi giây thì sang luôn, ngắn mấy cũng được. */
export const FLICK = 160;
/** Kéo được `d` px (dương = đi tới) với tốc độ `speed` px/giây lúc buông: tới (1), lui (−1) hay về chỗ cũ (0). */
export function choose(d: number, speed: number): -1 | 0 | 1 {
  const way = Math.sign(d) as -1 | 0 | 1;
  if (Math.abs(speed) > FLICK) return Math.sign(speed) === way ? way : 0;
  return Math.abs(d) > NUDGE ? way : 0;
}

/** Tốc độ ngón tay lúc buông (px/giây) từ vết kéo gần nhất; ngón tay đã dừng lại rồi mới nhấc thì bằng 0. */
export function speedOf(trail: readonly (readonly [ms: number, px: number])[], now: number): number {
  const recent = trail.filter(([t]) => now - t < 100);
  if (recent.length < 2 || now - recent[recent.length - 1][0] > 50) return 0;
  const [t0, p0] = recent[0];
  const [t1, p1] = recent[recent.length - 1];
  return t1 > t0 ? ((p1 - p0) / (t1 - t0)) * 1000 : 0;
}

/** Trang dừng được ở đây: phim ở đâu (`s`, vh), chữ trượt tới đâu (`x`, px); của điểm dừng thứ mấy trong kịch bản. */
export type Halt = { stop: number; s: number; x: number };

export type Room = {
  /** Chỗ trống dưới hình cho chữ (px). */
  room: number;
  /** Mỗi đoạn chữ cao bao nhiêu (px). */
  texts: readonly number[];
  /** Đoạn cuối (hình thức mua) được đẩy hình lên, tối đa bấy nhiêu px — chừa thanh trạng thái và nút đóng. */
  lift: number;
};

/**
 * Các chỗ dừng của trang và chỗ đứng của từng đoạn chữ (`base`: chữ trượt tới đây thì đoạn đó vào đúng chỗ). Đoạn chữ cao hơn chỗ trống (cỡ chữ hệ
 * thống phóng to, máy thấp) thì có thêm chỗ dừng để đọc từ dòng đầu; đoạn cuối thì đẩy hình lên trước đã.
 */
export function haltsOf(
  stops: readonly { scene: number; s: number }[],
  { room, texts, lift }: Room,
): { halts: Halt[]; base: number[] } {
  const halts: Halt[] = [];
  const base: number[] = [];
  let x = 0;
  stops.forEach(({ scene, s }, stop) => {
    if (base[scene] === undefined) {
      base[scene] = scene ? x + room : 0;
      const over = Math.max(texts[scene] - room, 0);
      const free = scene === texts.length - 1 ? Math.min(over, lift) : 0;
      const end = base[scene] + over;
      for (x = base[scene] + free; x < end - 8; x = Math.min(x + (room + free) * 0.7, end))
        halts.push({ stop, s, x });
      x = end;
    }
    halts.push({ stop, s, x });
  });
  return { halts, base };
}
