// Màn hình 2,4 inch của DOCK (980 × 740 điểm thiết kế, theo hình trong sách hướng dẫn của hãng): màn chính, mã QR, đồng hồ khi nằm trên
// đế. Mọi chữ số và hình được vẽ sẵn MỘT lần lên một tấm rồi nạp lên GPU lúc dựng trang; giờ, pin, vạch sóng đổi thì từng miếng chỉ lấy hình ở
// chỗ khác trên tấm — khách đang cuộn không phải vẽ lại hay nạp lại hình nào (bản đầu nạp lại hơn 300 lần một lượt cuộn, cuộn bị giật).
// Cộng sáng lên mặt kính nên nền đen là trong suốt.
import * as THREE from 'three';

import { pen } from './kit';
import { QR } from './qr';

const JP = '"Noto Sans JP", "Hiragino Sans", "Yu Gothic", "Be Vietnam Pro", sans-serif';
const [W, H] = [980, 740];
/** Kích thước thật của vùng sáng (mm). */
const [MM_W, MM_H] = [49, 37];
/** Tấm hình: cạnh (px) và số px cho một điểm thiết kế. */
const SIDE = 1024;
const K = 0.8;
const GAP = 12;
const MAX = 72;

export type ScreenState = {
  /** 0 tắt … 1 sáng. */
  on: number;
  /** 0 màn chính … 1 mã QR. */
  qr: number;
  /** Nằm trên đế: chuyển sang đồng hồ. */
  docked: boolean;
  month: number;
  day: number;
  /** 0 = chủ nhật. */
  weekday: number;
  /** Phút trong ngày. */
  minute: number;
  bars: number;
  /** 0..100 */
  battery: number;
  charging: boolean;
  /** Hiện chữ 5G. */
  fast: boolean;
  users: number;
};

type Cell = { x: number; y: number; w: number; h: number };
type Font = Record<string, Cell & { advance: number; base: number }>;

export function makeScreen() {
  const sheet = document.createElement('canvas');
  sheet.width = sheet.height = SIDE;
  const c = pen(sheet);
  c.scale(K, K);
  c.textBaseline = 'alphabetic';
  let x = 0;
  let y = 0;
  let shelf = 0;
  const cell = (w: number, h: number, draw: () => void): Cell => {
    if (x + w > SIDE / K) {
      x = 0;
      y += shelf + GAP;
      shelf = 0;
    }
    c.save();
    c.translate(x, y);
    c.fillStyle = c.strokeStyle = '#fff';
    draw();
    c.restore();
    const at = { x, y, w, h };
    x += w + GAP;
    shelf = Math.max(shelf, h);
    return at;
  };
  const font = (chars: string, size: number, weight: number, style = ''): Font => {
    const face = `${style} ${weight} ${size}px ${JP}`;
    return Object.fromEntries(
      [...chars].map((s) => {
        c.font = face;
        const advance = c.measureText(s).width;
        const at = cell(advance + 4, size * 1.24, () => {
          c.font = face;
          c.textAlign = 'left';
          c.fillText(s, 2, size);
        });
        return [s, { ...at, advance, base: size }];
      }),
    );
  };

  const clock = font('0123456789:', 184, 600);
  const date = font('0123456789/ ()日月火水木金土', 58, 500);
  const small = font('0123456789%', 38, 600);
  const tiny = font('0123456789', 28, 700);
  const five = font('5G', 27, 700);
  const mode = font('ST', 40, 700, 'italic');
  const dot = cell(8, 8, () => c.fillRect(0, 0, 8, 8));
  const person = cell(40, 46, () => {
    c.lineWidth = 5;
    c.beginPath();
    c.arc(18, 14, 10, 0, 7);
    c.stroke();
    c.beginPath();
    c.arc(18, 44, 15, Math.PI, 0);
    c.stroke();
  });
  const wifi = cell(70, 52, () => {
    c.lineWidth = 7;
    c.lineCap = 'round';
    for (const r of [12, 24, 36]) {
      c.beginPath();
      c.arc(35, 45, r, -Math.PI * 0.77, -Math.PI * 0.23);
      c.stroke();
    }
  });
  const frame = cell(96, 40, () => {
    c.lineWidth = 4;
    c.strokeRect(3, 3, 80, 34);
    c.fillRect(87, 12, 7, 16);
  });
  const bolt = cell(30, 48, () => {
    c.beginPath();
    c.moveTo(18, 2);
    c.lineTo(2, 27);
    c.lineTo(13, 27);
    c.lineTo(8, 46);
    c.lineTo(27, 20);
    c.lineTo(15, 20);
    c.closePath();
    c.fill();
  });
  const slider = cell(788, 118, () => {
    c.fillStyle = '#2a333e';
    c.beginPath();
    c.roundRect(0, 0, 788, 118, 24);
    c.fill();
    c.fillStyle = '#fff';
    c.fillRect(40, 52, 48, 40);
    c.lineWidth = 7;
    c.beginPath();
    c.arc(76, 46, 16, Math.PI, 0);
    c.lineTo(92, 50);
    c.stroke();
    c.lineWidth = 6;
    c.beginPath();
    for (const at of [116, 140]) {
      c.moveTo(at, 43);
      c.lineTo(at + 16, 60);
      c.lineTo(at, 77);
    }
    c.stroke();
    c.font = `500 48px ${JP}`;
    c.textAlign = 'center';
    c.fillText('スライドしてロック解除', 486, 80);
  });
  const pager = cell(60, 24, () => {
    for (const [at, color] of [
      [12, '#fff'],
      [48, '#6b7480'],
    ] as const) {
      c.fillStyle = color;
      c.beginPath();
      c.arc(at, 12, 10, 0, 7);
      c.fill();
    }
  });
  const n = QR.length;
  const unit = Math.floor(470 / (n + 4));
  const side = unit * (n + 4);
  const code = cell(side, side, () => {
    c.fillRect(0, 0, side, side);
    c.fillStyle = '#000';
    QR.forEach((row, j) => {
      for (let i = 0; i < n; i++) if (row[i] === '1') c.fillRect((i + 2) * unit, (j + 2) * unit, unit, unit);
    });
  });
  const caption = cell(520, 60, () => {
    c.font = `600 46px ${JP}`;
    c.textAlign = 'center';
    c.fillText('QRコードで接続', 260, 46);
  });

  const map = new THREE.CanvasTexture(sheet);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;

  /* ---------- Các miếng ghép thành màn hình ---------- */
  const place = new Float32Array(MAX * 12);
  const from = new Float32Array(MAX * 8);
  const tint = new Float32Array(MAX * 16);
  const g = new THREE.BufferGeometry();
  const attribute = (name: string, data: Float32Array, size: number) => {
    const a = new THREE.BufferAttribute(data, size);
    a.setUsage(THREE.DynamicDrawUsage);
    g.setAttribute(name, a);
    return a;
  };
  const places = attribute('position', place, 3);
  const froms = attribute('uv', from, 2);
  const tints = attribute('color', tint, 4);
  g.setIndex(Array.from({ length: MAX }, (_, i) => [0, 2, 1, 1, 2, 3].map((k) => i * 4 + k)).flat());
  const mesh = new THREE.Mesh(
    g,
    new THREE.MeshBasicMaterial({
      map,
      vertexColors: true,
      transparent: true,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
      toneMapped: false,
    }),
  );
  mesh.frustumCulled = false;
  mesh.renderOrder = 3;

  const WHITE = new THREE.Color('#fff');
  const GLASS = new THREE.Color('#0a0e13');
  const DIM = new THREE.Color('#4b525c');
  const FULL = new THREE.Color('#5fc06f');
  let used = 0;
  let alpha = 1;
  /** Một miếng: hình `at` trên tấm đặt vào ô (x, y, w, h) của màn hình. */
  const put = (at: Cell, x: number, y: number, w = at.w, h = at.h, color = WHITE) => {
    if (used >= MAX || alpha <= 0) return;
    const inset = at === dot ? 2 : 0;
    for (let k = 0; k < 4; k++) {
      const right = k & 1;
      const low = k >> 1;
      const i = used * 4 + k;
      place[i * 3] = ((x + right * w) / W - 0.5) * MM_W;
      place[i * 3 + 1] = (0.5 - (y + low * h) / H) * MM_H;
      from[i * 2] = ((right ? at.x + at.w - inset : at.x + inset) * K) / SIDE;
      from[i * 2 + 1] = 1 - ((low ? at.y + at.h - inset : at.y + inset) * K) / SIDE;
      tint[i * 4] = color.r;
      tint[i * 4 + 1] = color.g;
      tint[i * 4 + 2] = color.b;
      tint[i * 4 + 3] = alpha;
    }
    used++;
  };
  const widthOf = (f: Font, s: string) => [...s].reduce((sum, k) => sum + f[k].advance, 0);
  const say = (f: Font, s: string, x: number, base: number, align: 'left' | 'center' | 'right' = 'left') => {
    let at = x - (align === 'left' ? 0 : widthOf(f, s) / (align === 'center' ? 2 : 1));
    for (const k of s) {
      put(f[k], at - 2, base - f[k].base);
      at += f[k].advance;
    }
  };

  /** Dòng trạng thái: 5G, 4 vạch sóng, ST = chế độ thường, pin. */
  const status = (s: ScreenState, x: number, y: number, right: number) => {
    if (s.fast) say(five, '5G', x, y - 24);
    for (let i = 0; i < 4; i++)
      put(dot, x + 40 + i * 15, y - (i + 1) * 12, 10, (i + 1) * 12, i < s.bars ? WHITE : DIM);
    say(mode, 'ST', x + 110, y);
    say(small, `${s.battery}%`, right - 104, y - 1, 'right');
    put(dot, right - 91, y - 33, 72 * Math.max(s.battery / 100, 0.03), 26, FULL);
    put(frame, right - 98, y - 40);
    if (s.charging) put(bolt, right - 72, y - 44);
  };
  const time = (minute: number) => `${Math.floor(minute / 60)}:${String(minute % 60).padStart(2, '0')}`;
  const WEEK = '日月火水木金土';

  let last = '';
  const set = (s: ScreenState) => {
    const key = Object.values(s).join();
    if (key === last) return;
    last = key;
    used = 0;
    alpha = Math.min(s.on, 1);
    put(dot, 0, 0, W, H, GLASS);
    const home = (1 - s.qr) * alpha;
    const scan = s.qr * alpha;
    if (s.docked) {
      status(s, 190, 226, 806);
      say(date, `${s.month}/${s.day} (${WEEK[s.weekday]})`, W / 2, 378, 'center');
      say(clock, time(s.minute), W / 2, 590, 'center');
    } else {
      status(s, 26, 78, 960);
      put(person, 214, 36);
      if (s.users) say(tiny, String(s.users), 252, 56);
      put(wifi, 290, 32);
      const two = (v: number) => String(v).padStart(2, '0');
      alpha = home;
      say(date, `${two(s.month)}/${two(s.day)} (${WEEK[s.weekday]})`, W / 2, 212, 'center');
      say(clock, time(s.minute), W / 2, 412, 'center');
      put(slider, 96, 502);
      put(pager, 460, 664);
      alpha = scan;
      put(code, (W - side) / 2, 128);
      put(caption, (W - 520) / 2, 640);
    }
    g.setDrawRange(0, used * 6);
    places.needsUpdate = froms.needsUpdate = tints.needsUpdate = true;
  };
  return { mesh, set, sheet };
}
