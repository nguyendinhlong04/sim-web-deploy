// Kịch bản trang Khám phá (L13, DOCK): phim đi tới đâu thì máy quay, giờ trong ngày và từng món đồ đứng ở đâu.
// Thuần dữ liệu + phép nội suy — chạy trong trang 3D (`page/`), có test riêng. Khoảng cách: 10 cm; góc: độ; giờ: tính từ 0 giờ
// của ngày đầu (30 = 6 giờ sáng hôm sau) để trời đi liền mạch qua nhiều ngày.
//
// Trục của kịch bản tính bằng vh (1 = 1% chiều cao khung hiển thị, đúng bằng quãng cuộn khi trang cuộn tự do), 0 = lúc đoạn chữ vào chỗ. Mỗi
// chuyển động tự khai từ đâu tới đâu; máy quay sang đoạn sau đi cùng lúc chữ đổi (−42 → 12). Hai chuyển động nối tiếp cùng chiều thì đi liền,
// không dừng ở mốc (`tracksOf`). Giữa đoạn đừng để quãng nào không có gì chuyển động: phim tua nhanh qua đó trông như bị khựng.
//
// (23/12/2026, chủ dự án: "mỗi lần vuốt thì nội dung tua nhanh, chậm dần rồi dừng ở điểm đích") Phim chỉ đứng yên ở các ĐIỂM DỪNG (`stopsOf`): hết mỗi
// đoạn, từng bộ phận ở "Cận cảnh", từng ngày dùng thử. Vuốt một lần = phim chạy trọn tới điểm dừng kế tiếp (`follow.ts`), nhịp nhanh chậm tính
// theo quãng mắt thấy chứ không theo vh (`pace.ts`).

export type Device = 'l13' | 'dock';

/** Một khung hình: phim đang ở đâu thì mọi con số dưới đây được nội suy giữa hai mốc gần nhất của chính số đó. */
export type Pose = {
  hour: number;
  /** Máy quay: tâm nhìn (x, y, z), khung phải nằm trọn (w × h), góc nhìn xuống. */
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  pitch: number;
  /** L13: chỗ đứng, góc xoay, nghiêng để xem đáy; dây nguồn / dây LAN còn cách máy bao nhiêu mm. */
  lx: number;
  ly: number;
  lz: number;
  lyaw: number;
  ltilt: number;
  plug: number;
  llan: number;
  /** Đèn L13: sáng, đã vào mạng, sóng tốt (1) hay còn đang dò (0). */
  lamp: number;
  ok: number;
  sig: number;
  /** DOCK: đế (dx, dz, dyaw), nhấc khỏi đế (lift, mm), rời đế (free) và tư thế cầm tay (u…). */
  dx: number;
  dz: number;
  dyaw: number;
  lift: number;
  free: number;
  ux: number;
  uy: number;
  uz: number;
  urx: number;
  ury: number;
  urz: number;
  dlan: number;
  /** Màn hình DOCK: 0 tắt, 1 màn chờ, 2 mã QR; pin 0..1; số vạch sóng. */
  screen: number;
  bat: number;
  bars: number;
  /** Sóng 5G rơi xuống máy, sóng vào qua cửa sổ, căn phòng, đồ dùng quanh máy, sóng WiFi lan trên bàn. */
  signal: number;
  inlet: number;
  room: number;
  crowd: number;
  wave: number;
  reach: number;
  /** Thước đo, nhãn cạnh đèn / màn hình. */
  ruler: number;
  tag: number;
  /** Điện thoại của khách: hiện, hình trên màn, bước của hình, chỗ đứng. */
  phone: number;
  pic: number;
  show: number;
  px: number;
  pz: number;
  pyaw: number;
  /** Vòng thời gian quanh chân máy: hiện, số vạch (31 ngày, 3 ngày, 12 tháng), sáng tới đâu, bán kính, nhãn đếm. */
  dial: number;
  marks: number;
  fill: number;
  round: number;
  count: number;
  /** Bóng máy đi theo mặt trời; gió đẩy mây; đêm trôi nhanh thì trời chỉ chuyển hoàng hôn, trang không chớp tối (1). */
  sun: number;
  wind: number;
  calm: number;
  /** "Cận cảnh": bộ phận đang xem, viền sáng quanh bộ phận đó. */
  part: number;
  mark: number;
};

/** Hình trên màn điện thoại (`Pose.pic`). */
export const PIC = { scan: 0, call: 1, chatL13: 2, chatDock: 3 } as const;

export type SceneId =
  | 'l13-hero'
  | 'l13-plug'
  | 'l13-5g'
  | 'l13-signal'
  | 'l13-lan'
  | 'l13-size'
  | 'l13-close'
  | 'l13-32'
  | 'l13-month'
  | 'l13-trial'
  | 'l13-care'
  | 'l13-price'
  | 'dock-hero'
  | 'dock-lift'
  | 'dock-qr'
  | 'dock-5g'
  | 'dock-48'
  | 'dock-day'
  | 'dock-close'
  | 'dock-home'
  | 'dock-trial'
  | 'dock-care'
  | 'dock-price';

/** [từ, tới (vh, tính từ lúc đoạn chữ vào chỗ; âm = đoạn trước còn trên màn), thay đổi, 'even' = đi đều thay vì chậm hai đầu]. */
export type Move = readonly [from: number, to: number, change: Partial<Pose>, ease?: 'even'];
/** Đoạn chữ dài bao nhiêu vh (đoạn cuối: cuộn thêm bao nhiêu vh là hết trang), trong đó có những chuyển động nào. */
export type Scene = readonly [id: SceneId, length: number, moves: readonly Move[]];

/** Một bộ phận ở "Cận cảnh": tư thế máy quay + chỗ đặt viền sáng (khối, tâm, mặt quay về đâu, rộng × cao, bo góc — mm). */
export type Part = {
  pose: Partial<Pose>;
  ring: {
    on: 'l13' | 'unit';
    at: readonly [number, number, number];
    face: 'front' | 'back' | 'top' | 'bottom';
    size: readonly [w: number, h: number, r: number];
  } | null;
};

export type Film = {
  /** Trước khi mở: trời hửng sáng, máy quay lưng — trang vừa mở thì chạy từ đây tới `start`. */
  dawn: Partial<Pose>;
  start: Pose;
  /** Ngày đầu tiên của 3 ngày dùng thử, đếm từ 0 theo `hour`; phim dừng ở đâu khi hết ngày 1, ngày 2 (hết ngày 3 = hết đoạn). */
  trialDay: number;
  days: readonly number[];
  /** "Cận cảnh" là đoạn thứ mấy; các bộ phận, cùng thứ tự `copy.parts`; chỗ của từng bộ phận trong đoạn đó (vh). */
  close: number;
  parts: readonly Part[];
  stops: readonly number[];
  scenes: readonly Scene[];
};

const BASE: Pose = {
  hour: 7.6,
  x: 0,
  y: 1,
  z: 0,
  w: 1.66,
  h: 2.74,
  pitch: 2,
  lx: 0,
  ly: 0,
  lz: 0,
  lyaw: -56,
  ltilt: 0,
  plug: 700,
  llan: 700,
  lamp: 0,
  ok: 0,
  sig: 1,
  dx: 0,
  dz: 0,
  dyaw: -58,
  lift: 0,
  free: 0,
  ux: 0,
  uy: 0.95,
  uz: 0.3,
  urx: 0,
  ury: -82,
  urz: 0,
  dlan: 700,
  screen: 1,
  bat: 1,
  bars: 4,
  signal: 0,
  inlet: 0,
  room: 0,
  crowd: 0,
  wave: 0,
  reach: 0,
  ruler: 0,
  tag: 0,
  phone: 0,
  pic: PIC.scan,
  show: 0,
  px: 0.62,
  pz: 0.5,
  pyaw: -17,
  dial: 0,
  marks: 31,
  fill: 0,
  round: 1.3,
  count: 0,
  sun: 0,
  wind: 0,
  calm: 0,
  part: 0,
  mark: 0,
};

/* ---------- "Cận cảnh": mỗi bộ phận một điểm dừng ---------- */

/** Hai bộ phận cách nhau bao nhiêu vh. */
export const STEP = 46;
/** Phần cuối mỗi đoạn dành cho máy quay sang đoạn sau. */
const LEAVE = 42;

/**
 * Chuyển động của "Cận cảnh" suy từ danh sách bộ phận: vào bộ phận đầu, ra từ bộ phận cuối. Giữa hai chỗ đó trang không dùng khung hình nội suy —
 * máy tự quay hẳn sang bộ phận được chọn (`follow.ts`).
 */
function closeUp(parts: readonly Part[], rest: Partial<Pose>) {
  const keys = [...new Set(parts.flatMap((p) => Object.keys(p.pose)))] as (keyof Pose)[];
  const full = (p: Part): Partial<Pose> =>
    Object.fromEntries(keys.map((k) => [k, p.pose[k] ?? rest[k] ?? BASE[k]]));
  const stops = parts.map((_, j) => 20 + j * STEP);
  const moves = parts.flatMap((p, j): Move[] =>
    j === 0
      ? [
          [-LEAVE, 12, full(p)],
          [-20, -19, { part: 0 }],
          [6, 14, { mark: 1 }],
        ]
      : [
          [stops[j - 1], stops[j], full(p)],
          [stops[j] - STEP / 2 - 1, stops[j] - STEP / 2, { part: j }],
        ],
  );
  return { moves, stops, length: stops[stops.length - 1] + 22 + LEAVE };
}

const L13_PARTS: readonly Part[] = [
  {
    pose: { lyaw: -12, x: -0.02, y: 0.44, w: 1.16, h: 1.0, pitch: 6 },
    ring: { on: 'l13', at: [0, 40, 50], face: 'front', size: [25, 38, 5] },
  },
  {
    pose: { lyaw: 14, x: 0.06, y: 0.72, w: 1.1, h: 0.94, pitch: 7 },
    ring: { on: 'l13', at: [0, 70, 50], face: 'front', size: [16.5, 16.5, 8.24] },
  },
  {
    pose: { lyaw: 202, x: 0.05, y: 0.5, w: 1.16, h: 1.0, pitch: 7 },
    ring: { on: 'l13', at: [0, 49.5, -50], face: 'back', size: [23, 36, 4] },
  },
  {
    pose: { lyaw: 330, x: 0, y: 1.98, w: 1.42, h: 1.12, pitch: 46 },
    ring: { on: 'l13', at: [0, 207.1, 0], face: 'top', size: [15, 15, 7.49] },
  },
  {
    pose: { ltilt: -76, lyaw: 365, ly: 0.56, lz: 0.2, x: 0, y: 0.56, w: 1.24, h: 1.12, pitch: 8, plug: 700 },
    ring: { on: 'l13', at: [-8.2, 0, 2.9], face: 'bottom', size: [51, 13, 6.4] },
  },
];
const L13_CLOSE = closeUp(L13_PARTS, { plug: 0 });

const DOCK_PARTS: readonly Part[] = [
  { pose: { uy: 0.8, urx: -4, ury: -8, x: 0, y: 0.8, z: 0, w: 1.12, h: 0.78, pitch: 2 }, ring: null },
  {
    pose: { uy: 0.8, urx: 34, ury: -20, x: 0.24, y: 0.98, z: 0, w: 0.98, h: 0.7, pitch: 14 },
    ring: { on: 'unit', at: [45, 36.6, 0], face: 'top', size: [18, 8.4, 4.19] },
  },
  {
    pose: { uy: 0.95, urx: -62, ury: -12, x: 0.2, y: 0.86, z: 0.02, w: 1.1, h: 0.78, pitch: 4 },
    ring: { on: 'unit', at: [43, -36.2, 0], face: 'bottom', size: [17, 9.4, 4.69] },
  },
  {
    pose: { uy: 0.95, urx: -62, ury: 12, x: -0.2, y: 0.86, z: 0.02, w: 1.1, h: 0.78, pitch: 4 },
    ring: { on: 'unit', at: [-40, -36.2, 0], face: 'bottom', size: [24, 9.4, 4.69] },
  },
];
const DOCK_CLOSE = closeUp(DOCK_PARTS, {});

/* ---------- Bảng phân cảnh: mỗi chuyển động một dòng ---------- */
// prettier-ignore
const L13: Film = {
  dawn: { hour: 5.9, lyaw: -126, w: 1.95, h: 3.1 },
  start: { ...BASE, hour: 8.6, w: 1.7, h: 2.8, pitch: 3, lyaw: -14 },
  trialDay: 1,
  days: [64, 142],
  close: 6,
  parts: L13_PARTS,
  stops: L13_CLOSE.stops,
  scenes: [
    ['l13-hero', 60, []],
    // Cắm nguồn sau lưng → quay ra trước, đèn sang xanh.
    ['l13-plug', 164, [
      [-42, 12, { hour: 8.8, lyaw: -152, x: 0.05, y: 0.4, w: 1.15, h: 1.15, pitch: 9 }],
      [-18, 14, { plug: 60 }],
      [14, 34, { plug: 0 }],
      [34, 40, { lamp: 1 }],
      [28, 88, { lyaw: -16, x: 0, y: 0.45, w: 0.95, h: 1.0, pitch: 5 }],
      [76, 84, { tag: 1 }],
      [92, 98, { ok: 1 }],
      [88, 122, { lyaw: -8, hour: 9.4 }],
    ]],
    // 5G xuống máy, cuộc gọi về nhà rõ nét.
    ['l13-5g', 124, [
      [-44, -34, { tag: 0 }],
      [-42, 14, { hour: 10, lx: -0.42, lyaw: -22, x: 0.03, y: 1.6, h: 3.5, w: 2.3, pitch: 1.6 }],
      [-24, -23, { pic: PIC.call, show: 1 }],
      [-14, 14, { signal: 1 }],
      [6, 36, { phone: 1 }],
      [14, 82, { hour: 10.6, lyaw: -8 }],
    ]],
    // Đèn đang dò → ra gần cửa sổ, sóng vào, đèn xanh.
    ['l13-signal', 164, [
      [-46, -22, { phone: 0 }],
      [-46, -24, { signal: 0 }],
      [-42, 12, { hour: 11.2, lx: 0.14, lz: 0.16, lyaw: -12, x: 0.16, y: 0.5, w: 1.0, h: 1.0, pitch: 5 }],
      [-18, -8, { sig: 0 }],
      [6, 14, { tag: 1 }],
      [-20, -19, { inlet: 1 }],
      [13, 64, { room: 1, x: 0.1, y: 1.19, w: 2.74, h: 2.9, pitch: 6 }],
      [54, 78, { signal: 1 }],
      [52, 100, { lx: 0.42, lz: -0.34, hour: 12 }],
      [88, 98, { sig: 1 }],
      [92, 122, { w: 2.6, h: 2.76, lyaw: -4 }],
    ]],
    ['l13-lan', 124, [
      [-44, -34, { tag: 0 }],
      [-46, -24, { signal: 0 }],
      [-42, 12, { hour: 14, room: 0, lx: 0, lz: 0, lyaw: -156, x: -0.02, y: 0.5, w: 1.0, h: 1.05, pitch: 7 }],
      [-20, -19, { inlet: 0 }],
      [-12, 16, { llan: 70 }],
      [16, 40, { llan: 0 }],
      [12, 82, { lyaw: -166, hour: 14.6 }],
    ]],
    ['l13-size', 132, [
      [-46, -40, { lamp: 0, ok: 0 }],
      [-46, -18, { llan: 700, plug: 700 }],
      [-42, 14, { hour: 16.6, lyaw: 0, x: 0.06, y: 0.93, w: 2.75, h: 2.8, pitch: 13 }],
      [6, 22, { ruler: 1 }],
      [14, 88, { hour: 16.8, pitch: 11 }],
    ]],
    // Máy quay vừa tới hàng đèn thì đèn sáng.
    ['l13-close', L13_CLOSE.length, [
      [-46, -34, { ruler: 0 }],
      [-LEAVE, 12, { hour: 17 }],
      [-14, 0, { lamp: 1 }],
      [-1, 0, { ok: 1 }],
      ...L13_CLOSE.moves,
    ]],
    // Tối: WiFi lan tới từng thiết bị trong nhà.
    ['l13-32', 124, [
      [-44, -36, { mark: 0 }],
      [-42, 14, { hour: 19.1, ltilt: 0, ly: 0, lz: 0, lyaw: 356, x: 0, y: 0.36, w: 5.6, h: 4.4, pitch: 24 }],
      [-38, -12, { plug: 0 }],
      [-14, 22, { crowd: 1 }],
      [-4, 14, { wave: 1 }],
      [-4, 82, { reach: 4.6 }],
      [14, 82, { hour: 19.8, lyaw: 366 }],
    ]],
    // Cả tháng: 31 vạch sáng đều như nhau, mây trôi nhanh.
    ['l13-month', 138, [
      [-46, -26, { wave: 0 }],
      [-42, -8, { crowd: 0 }],
      [-42, 12, { hour: 20.4, x: 0, y: 0.62, w: 3.5, h: 3.5, pitch: 23, lyaw: 346 }],
      [-12, -11, { fill: 1 }],
      [-8, 10, { dial: 1 }],
      [2, 12, { count: 1 }],
      [12, 96, { hour: 21, fill: 31, wind: 2.6, lyaw: 368 }, 'even'],
    ]],
    // Ba ngày: mặt trời đi qua ba lần, bóng máy quét như đồng hồ nắng.
    ['l13-trial', 252, [
      [-46, -30, { dial: 0, count: 0 }],
      [-42, 14, { hour: 33.4, x: 0, y: 0.88, w: 2.9, h: 3.0, pitch: 17, lyaw: 344 }],
      [-24, -23, { marks: 3, fill: 0 }],
      [0, 14, { calm: 1 }],
      [-6, 14, { sun: 1 }],
      [0, 14, { dial: 1, count: 1 }],
      [14, 64, { hour: 37 }, 'even'],
      [64, 108, { hour: 67.4, y: 0.4, w: 5.3, h: 4.3, pitch: 24 }],
      [80, 110, { crowd: 1 }],
      [108, 142, { hour: 69 }, 'even'],
      [142, 166, { crowd: 0 }],
      [142, 184, { hour: 81, y: 0.88, w: 2.9, h: 3.0, pitch: 17, lyaw: 364 }],
      [184, 210, { hour: 84.6 }, 'even'],
    ]],
    // Mười hai tháng: đèn luôn xanh, cần gì thì nhắn cửa hàng ngay trong app.
    ['l13-care', 158, [
      [-46, -30, { dial: 0, count: 0 }],
      [-42, -14, { sun: 0 }],
      [-42, 12, { hour: 88.6, lx: -0.46, lyaw: 370, x: 0.04, y: 0.9, w: 2.4, h: 2.75, pitch: 12 }],
      [-24, -23, { marks: 12, fill: 1, round: 0.98, pic: PIC.chatL13, show: 0, px: 0.72, pz: 0.42, pyaw: -17 }],
      [-4, 12, { calm: 0 }],
      [-4, 12, { dial: 1, count: 1 }],
      [12, 116, { fill: 12, hour: 88.9 }, 'even'],
      [12, 48, { phone: 1, x: 0.09, y: 0.75, w: 2.26, h: 2.06 }],
      [58, 62, { show: 0.35 }],
      [72, 76, { show: 0.68 }],
      [86, 90, { show: 1 }],
    ]],
    ['l13-price', 60, [
      [-46, -24, { phone: 0, dial: 0, count: 0 }],
      [-42, 14, { hour: 93.4, lx: 0, lyaw: 326, x: 0, y: 1.42, w: 1.8, h: 3.4, pitch: 4 }],
      [14, 56, { hour: 94, lyaw: 338 }],
    ]],
  ],
};

// prettier-ignore
const DOCK: Film = {
  dawn: { hour: 5.9, dyaw: -118, w: 2.4, h: 1.8 },
  start: { ...BASE, hour: 7.2, y: 0.5, w: 2.05, h: 1.5, pitch: 9, dyaw: -16, marks: 3, round: 1.12 },
  trialDay: 1,
  days: [58, 142],
  close: 5,
  parts: DOCK_PARTS,
  stops: DOCK_CLOSE.stops,
  scenes: [
    ['dock-hero', 60, []],
    // Nhấc khỏi đế, xoay nghiêng để thấy máy mỏng; từ đây tới hết một ngày pin máy luôn ở ngoài đế.
    ['dock-lift', 130, [
      [-42, 2, { dyaw: -8, lift: 74, y: 0.78, h: 1.9, pitch: 6 }],
      [-6, 26, { free: 1 }],
      [2, 26, { y: 0.92, w: 1.75, h: 1.5, pitch: 3 }],
      [20, 44, { dz: -5.5 }],
      [22, 88, { ury: -56, hour: 7.4 }],
    ]],
    ['dock-qr', 124, [
      [-42, 12, { hour: 7.66, ux: -0.42, uy: 0.86, uz: -0.1, urx: -5, ury: 16, x: 0.06, y: 0.82, w: 2.5, h: 2.0, pitch: 4 }],
      [-24, -16, { screen: 2 }],
      [-24, -23, { px: 0.72 }],
      [-14, 18, { phone: 1 }],
      [18, 32, { show: 1 }],
      [12, 82, { ury: 8 }],
    ]],
    // Vạch sóng đầy dần rồi 5G rơi xuống máy.
    ['dock-5g', 128, [
      [-46, -22, { phone: 0 }],
      [-42, 12, { hour: 7.8, ux: 0, uy: 0.72, uz: 0, urx: -4, ury: 12, x: 0, y: 0.76, w: 0.8, h: 0.62, pitch: 2 }],
      [-36, -28, { screen: 1 }],
      [-30, -26, { bars: 1 }],
      [6, 14, { tag: 1 }],
      [14, 40, { bars: 4 }, 'even'],
      [40, 76, { hour: 7.9, y: 0.98, w: 1.95, h: 2.3, ury: -8 }],
      [48, 72, { signal: 1 }],
    ]],
    ['dock-48', 124, [
      [-46, -36, { tag: 0 }],
      [-46, -24, { signal: 0 }],
      [-42, 14, { hour: 7.95, uy: 0.082, urx: -90, ury: -10, x: 0, y: 0.12, w: 5.2, h: 4.2, pitch: 30 }],
      [-14, 22, { crowd: 1 }],
      [0, 14, { wave: 1 }],
      [-2, 82, { reach: 4.4 }],
      [14, 82, { hour: 8, ury: 6 }],
    ]],
    ['dock-close', DOCK_CLOSE.length, [
      [-46, -28, { wave: 0 }],
      [-42, -8, { crowd: 0 }],
      ...DOCK_CLOSE.moves,
    ]],
    // Một ngày ở ngoài: đồng hồ chạy từ 8 giờ sáng tới chiều.
    ['dock-day', 168, [
      [-44, -36, { mark: 0 }],
      [-42, 12, { uy: 0.8, urx: -5, ury: -16, x: 0, y: 0.94, z: 0, w: 1.66, h: 1.9, pitch: 3 }],
      [-8, 12, { signal: 1 }],
      [2, 12, { count: 1 }],
      [12, 122, { hour: 17, bat: 0.02, ury: 12 }, 'even'],
    ]],
    // Về nhà: đặt xuống đế là sạc; xoay ra sau xem cổng LAN.
    ['dock-home', 208, [
      [-46, -34, { count: 0 }],
      [-46, -26, { signal: 0 }],
      [-44, -10, { dz: 0 }],
      [-42, 12, { hour: 19, dyaw: -20, uy: 1.1, urx: 0, ury: -20, x: 0, y: 0.76, z: 0, w: 2.05, h: 1.9, pitch: 7 }],
      [-12, 14, { free: 0 }],
      [12, 32, { lift: 0 }],
      [14, 36, { y: 0.5, h: 1.5 }],
      [36, 160, { bat: 0.44 }, 'even'],
      [24, 86, { dyaw: -158 }],
      [40, 88, { y: 0.42, pitch: 15 }],
      [62, 86, { dlan: 80 }],
      [86, 104, { dlan: 0 }],
      [112, 161, { dyaw: -24, hour: 19.4, y: 0.5, pitch: 8 }],
    ]],
    // Ở nhà → chỗ làm → trên đường về.
    ['dock-trial', 250, [
      [-46, -22, { dlan: 700 }],
      [-42, 14, { hour: 33.2, dyaw: -22, y: 0.42, w: 2.6, h: 1.95, pitch: 19 }],
      [-24, -23, { marks: 3, fill: 0, round: 1.12, bat: 1 }],
      [0, 14, { calm: 1 }],
      [0, 14, { dial: 1, count: 1 }],
      [14, 58, { hour: 35.8, dyaw: -12 }, 'even'],
      [58, 106, { hour: 60.4 }],
      [58, 78, { lift: 90 }],
      [60, 62, { ux: 0, uy: 0.082, uz: 0, urx: -90, ury: -6 }],
      [64, 106, { y: 0.14, w: 5.0, h: 4.1, pitch: 30 }],
      [70, 104, { free: 1 }],
      [88, 112, { dz: -5.5, crowd: 1 }],
      [106, 142, { hour: 62.6, ury: 6 }, 'even'],
      [142, 166, { crowd: 0 }],
      [142, 182, { hour: 87.6, uy: 0.8, urx: -5, ury: -16, y: 0.86, w: 2.6, h: 2.3, pitch: 13 }],
      [168, 184, { signal: 1 }],
      [182, 208, { hour: 89.6, ury: 8, wind: 3.6 }, 'even'],
    ]],
    ['dock-care', 158, [
      [-46, -26, { signal: 0, dial: 0, count: 0 }],
      [-44, -12, { dz: 0, dx: 0.4 }],
      [-42, 12, { hour: 91.4, dyaw: -30, uy: 1.2, x: 0.03, y: 0.6, w: 2.58, h: 1.96, pitch: 14 }],
      [-42, -22, { calm: 0 }],
      [-24, -23, { marks: 12, fill: 1, round: 1.0, pic: PIC.chatDock, show: 0, px: -0.77, pz: 0.36, pyaw: 17 }],
      [-16, 10, { free: 0 }],
      [4, 24, { lift: 0 }],
      [0, 14, { dial: 1, count: 1 }],
      [14, 116, { fill: 12, hour: 92.2 }, 'even'],
      [12, 46, { phone: 1 }],
      [58, 62, { show: 0.35 }],
      [72, 76, { show: 0.68 }],
      [86, 90, { show: 1 }],
    ]],
    ['dock-price', 60, [
      [-46, -24, { phone: 0, dial: 0, count: 0 }],
      [-42, 14, { hour: 93.6, dx: 0, dyaw: -32, x: 0, y: 0.72, w: 2.05, h: 1.9, pitch: 9 }],
      [14, 56, { hour: 94, dyaw: -20 }],
    ]],
  ],
};

export const FILMS: Record<Device, Film> = { l13: L13, dock: DOCK };

/* ---------- Nội suy ---------- */

export const POSE_KEYS = Object.keys(BASE) as (keyof Pose)[];
/** Đổi thẳng, không đi qua giá trị ở giữa. */
export const STEPPED: ReadonlySet<keyof Pose> = new Set(['marks', 'pic', 'part']);

/** Khung nhìn phóng / thu theo tỉ lệ (gấp đôi rồi gấp đôi), không theo hiệu — mắt thấy tốc độ phóng đều. */
export const SCALED: ReadonlySet<keyof Pose> = new Set(['w', 'h']);

/** Các mốc của MỘT con số: vị trí, giá trị, độ dốc tại mốc. */
type Track = { at: number[]; to: number[]; slope: number[] };
export type Timeline = {
  /** Đoạn `i` bắt đầu ở đâu trên trục của cả trang. */
  starts: number[];
  length: number;
  tracks: Record<keyof Pose, Track>;
};

/** 'even': vào và ra êm trong 14% đầu / cuối, giữa đi đều. */
const SOFT = 0.14;
const unit = (n: keyof Pose, v: number) => (SCALED.has(n) ? Math.log(v) : v);

/**
 * Mốc của từng con số trên trục cả trang. Độ dốc tại mốc theo Fritsch–Carlson (nội suy bậc ba đơn điệu): hai chuyển động nối tiếp cùng
 * chiều thì đi liền tốc độ, đổi chiều hoặc nghỉ thì về 0 — không giật, không vượt quá giá trị ở mốc.
 */
export function tracksOf(film: Film): Timeline {
  const starts: number[] = [];
  let length = 0;
  for (const [, vh] of film.scenes) {
    starts.push(length);
    length += vh;
  }
  const tracks = Object.fromEntries(
    POSE_KEYS.map((n) => [n, { at: [-1e3], to: [unit(n, film.start[n])], slope: [] } as Track]),
  ) as Timeline['tracks'];
  film.scenes.forEach(([id, , moves], i) => {
    for (const [from, to, change, ease] of moves)
      for (const n of Object.keys(change) as (keyof Pose)[]) {
        const t = tracks[n];
        const a = starts[i] + from;
        const b = starts[i] + to;
        const last = t.at.length - 1;
        const v = t.to[last];
        const next = unit(n, change[n] as number);
        if (a < t.at[last] - 1e-6 || b <= a)
          throw new Error(`${id}: "${n}" từ ${from} đè lên chuyển động trước`);
        if (a > t.at[last] + 1e-6) {
          t.at.push(a);
          t.to.push(v);
        }
        if (ease === 'even') {
          const edge = SOFT / (2 * (1 - SOFT));
          t.at.push(a + (b - a) * SOFT, b - (b - a) * SOFT);
          t.to.push(v + (next - v) * edge, next - (next - v) * edge);
        }
        t.at.push(b);
        t.to.push(next);
      }
  });
  for (const n of POSE_KEYS) {
    const { at, to, slope } = tracks[n];
    for (let k = 0; k < at.length; k++) {
      const h0 = at[k] - at[k - 1];
      const h1 = at[k + 1] - at[k];
      const d0 = (to[k] - to[k - 1]) / h0;
      const d1 = (to[k + 1] - to[k]) / h1;
      slope.push(d0 * d1 > 0 ? (3 * (h0 + h1)) / ((2 * h1 + h0) / d0 + (h1 + 2 * h0) / d1) : 0);
    }
  }
  return { starts, length, tracks };
}

/** Khung hình tại vị trí `s` (vh, trục cả trang), ghi vào `out` (không tạo object mới mỗi khung). */
export function sample({ tracks }: Timeline, s: number, out: Pose): Pose {
  for (const n of POSE_KEYS) {
    const { at, to, slope } = tracks[n];
    let k = at.length - 1;
    while (k > 0 && at[k] > s) k--;
    let v: number;
    if (k === at.length - 1) v = to[k];
    else if (STEPPED.has(n)) v = s > at[k] ? to[k + 1] : to[k];
    else {
      const h = at[k + 1] - at[k];
      const t = (s - at[k]) / h;
      const u = 1 - t;
      v =
        u * u * ((1 + 2 * t) * to[k] + t * h * slope[k]) +
        t * t * ((3 - 2 * t) * to[k + 1] - u * h * slope[k + 1]);
    }
    out[n] = SCALED.has(n) ? Math.exp(v) : v;
  }
  return out;
}

/** Đoạn này đã trọn: mọi chuyển động của nó xong hết, máy quay chưa rời sang đoạn sau. */
export function restOf(film: Film, { starts }: Timeline, i: number): number {
  const next = film.scenes[i + 1];
  if (!next) return starts[i] + Math.max(...film.scenes[i][2].map(([, to]) => to));
  return starts[i + 1] + Math.min(0, ...next[2].map(([from]) => from)) - 0.5;
}

/** Phim đứng yên được ở đây: đoạn chữ thứ mấy, chỗ nào trên trục cả trang. */
export type Stop = { scene: number; s: number };

export function stopsOf(film: Film, line: Timeline): Stop[] {
  return film.scenes.flatMap(([id], scene) => {
    const start = line.starts[scene];
    const inside = scene === film.close ? film.stops : id.endsWith('-trial') ? film.days : [];
    const stops = inside.map((at) => ({ scene, s: start + at }));
    if (scene !== film.close) stops.push({ scene, s: scene ? restOf(film, line, scene) : 0 });
    return stops;
  });
}
