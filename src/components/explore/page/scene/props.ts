// Đạo cụ quanh máy: vòng sóng, các thiết bị nhỏ, đường đo, căn phòng có cửa sổ, chiếc điện thoại của khách. Đơn vị: 10 cm.
import * as THREE from 'three';
import { PIC } from '../../script';
import { QR } from './qr';
import { bake, outlineRound, pen, shape, slab, squircle, turn } from './kit';

// Vòng sóng 5G rơi từ trên trời xuống nắp máy (giữ đúng hình nắp). Chín vòng trong một lần vẽ: vòng trắng mờ tới đâu nằm ở màu của từng
// vòng, trộn kiểu "sáng lên" (nền × (1 − màu) + màu) nên ra đúng như màu trắng có độ mờ.
export function makeSignal(count = 9) {
  const path = new THREE.CatmullRomCurve3(
    turn(72)
      .slice(0, -1)
      .map((t) => {
        const [x, z] = squircle(t, 0.48, 0.48, 3.1);
        return new THREE.Vector3(x, 0, z);
      }),
    true,
  );
  const rings = new THREE.InstancedMesh(
    new THREE.TubeGeometry(path, 120, 0.0045, 5, true),
    new THREE.MeshBasicMaterial({
      transparent: true,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.CustomBlending,
      blendSrc: THREE.OneMinusDstColorFactor,
      blendDst: THREE.OneFactor,
    }),
    count,
  );
  rings.renderOrder = 5;
  rings.frustumCulled = false;
  const at = new THREE.Object3D(),
    light = new THREE.Color();
  for (let i = 0; i < count; i++) rings.setColorAt(i, light);
  // base: độ cao đích, wide/deep: tỉ lệ hình, level: 0..1, bend: tâm vòng ở xa lệch đi bao nhiêu
  rings.userData.set = (
    time: number,
    level: number,
    base: number,
    wide: number,
    deep: number,
    bendX = 0,
    bendZ = 0,
  ) => {
    rings.visible = level > 0.01;
    if (!rings.visible) return;
    for (let i = 0; i < count; i++) {
      const p = (i / count + time) % 1,
        far = 1 - p,
        s = 1 + far * far * 2.1,
        o = level * Math.min(p * 3.2, 1) * (0.25 + 0.75 * p) * Math.min((1 - p) * 9, 1);
      at.position.set(bendX * far, base + far * 2.3, bendZ * far);
      at.scale.set(wide * s, 1, deep * s);
      at.updateMatrix();
      rings.setMatrixAt(i, at.matrix);
      rings.setColorAt(i, light.setRGB(o, o, o, THREE.SRGBColorSpace));
    }
    rings.instanceMatrix.needsUpdate = true;
    if (rings.instanceColor) rings.instanceColor.needsUpdate = true;
  };
  return rings;
}

// Đồ dùng trong nhà cỡ mô hình: điện thoại, máy tính bảng, laptop, tivi
type CrowdRow = { r: number; n: number; from: number; to: number };
type Kind = 'phone' | 'tablet' | 'laptop' | 'tv';
type Spot = { x: number; z: number; r: number; kind: Kind };

export function makeCrowd(rows: CrowdRow[]) {
  const group = new THREE.Group();
  const kinds: Record<Kind, { w: number; h: number; y: number; r: number }> = {
    phone: { w: 0.17, h: 0.34, y: 0.18, r: 0.028 },
    tablet: { w: 0.42, h: 0.31, y: 0.165, r: 0.03 },
    laptop: { w: 0.52, h: 0.33, y: 0.18, r: 0.02 },
    tv: { w: 0.86, h: 0.49, y: 0.34, r: 0.016 },
  };
  const order: Kind[] = [
    'phone',
    'laptop',
    'phone',
    'tablet',
    'phone',
    'tv',
    'phone',
    'laptop',
    'tablet',
    'phone',
    'laptop',
  ];
  const spots: Spot[] = [],
    rMax = Math.max(...rows.map((x) => x.r));
  let grown = 1;
  let shown = '';
  let lively = 0;
  rows.forEach(({ r, n, from, to }, j: number) => {
    for (let i = 0; i < n; i++) {
      const a = ((from + ((to - from) * (i + 0.5)) / n) * Math.PI) / 180;
      spots.push({
        x: Math.sin(a) * r,
        z: Math.cos(a) * r * 0.86,
        r,
        kind: order[(i * 3 + j * 2) % order.length],
      });
    }
  });
  const shell = new THREE.MeshStandardMaterial({ color: '#dfe4ea', roughness: 0.42, metalness: 0.15 });
  // hình trên màn: danh sách tin, trang giấy, ô ảnh, phong cảnh
  const picture = (name: Kind, k: (typeof kinds)[Kind]) => {
    const canvas = document.createElement('canvas'),
      s = 420,
      w = (canvas.width = Math.round(k.w * s * 1.5)),
      h = (canvas.height = Math.round(k.h * s * 1.5)),
      c = pen(canvas);
    const wash = (a: string, b: string) => {
      const g = c.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, a);
      g.addColorStop(1, b);
      c.fillStyle = g;
      c.fillRect(0, 0, w, h);
    };
    const box = (x: number, y: number, bw: number, bh: number, color: string, r = 5) => {
      c.fillStyle = color;
      c.beginPath();
      c.roundRect(x * w, y * h, bw * w, bh * h, r);
      c.fill();
    };
    if (name === 'phone') {
      wash('#2f8df0', '#8fcbff');
      box(0.1, 0.1, 0.5, 0.045, '#ffffff');
      for (let i = 0; i < 5; i++)
        box(i % 2 ? 0.3 : 0.1, 0.22 + i * 0.145, 0.6, 0.1, i % 2 ? '#1765c9' : '#ffffff', 9);
    }
    if (name === 'laptop') {
      wash('#f4f9ff', '#e3f0ff');
      box(0, 0, 1, 0.12, '#2f8df0', 0);
      box(0.05, 0.22, 0.22, 0.66, '#b9dcff');
      for (let i = 0; i < 5; i++)
        box(0.34, 0.24 + i * 0.13, i === 4 ? 0.3 : 0.58, 0.055, i ? '#9fc3ea' : '#2f6fc4');
    }
    if (name === 'tablet') {
      wash('#dcedff', '#c6e2ff');
      ['#2f8df0', '#7cc4ff', '#1765c9', '#a9d8ff', '#1f7de0', '#5fb2fb'].forEach((color, i) =>
        box(0.06 + (i % 3) * 0.305, i < 3 ? 0.09 : 0.52, 0.27, 0.38, color, 8),
      );
    }
    if (name === 'tv') {
      wash('#1f7fe4', '#bfe2ff');
      c.fillStyle = '#ffffff';
      for (const [x, y, r] of [
        [0.24, 0.32, 0.07],
        [0.31, 0.29, 0.09],
        [0.39, 0.33, 0.065],
        [0.72, 0.22, 0.05],
        [0.78, 0.2, 0.065],
      ]) {
        c.beginPath();
        c.arc(x * w, y * h, r * h * 1.5, 0, 7);
        c.fill();
      }
      c.fillStyle = '#2f9d6b';
      c.beginPath();
      c.moveTo(0, h);
      c.lineTo(0, h * 0.78);
      c.quadraticCurveTo(w * 0.3, h * 0.5, w * 0.62, h * 0.8);
      c.lineTo(w, h * 0.92);
      c.lineTo(w, h);
      c.fill();
      c.fillStyle = '#1f8257';
      c.beginPath();
      c.moveTo(w * 0.35, h);
      c.quadraticCurveTo(w * 0.75, h * 0.52, w, h * 0.72);
      c.lineTo(w, h);
      c.fill();
    }
    const t = new THREE.CanvasTexture(canvas);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  };
  const dummy = new THREE.Object3D(),
    parts: { mine: Spot[]; faces: THREE.InstancedMesh; lay: (grow: number) => void }[] = [];
  const lit = new THREE.Color('#ffffff'),
    off = new THREE.Color('#33435a'),
    c = new THREE.Color();
  for (const name of Object.keys(kinds) as Kind[]) {
    const k = kinds[name];
    const mine = spots.filter((s) => s.kind === name);
    if (!mine.length) continue;
    const body = new THREE.ExtrudeGeometry(
      new THREE.Shape(outlineRound(k.w, k.h, k.r, 5).map(([x, y]) => new THREE.Vector2(x, y))),
      { depth: 0.018, bevelEnabled: true, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 },
    );
    const face = shape(outlineRound(k.w - 0.012, k.h - 0.012, Math.max(k.r - 0.008, 0.004), 5));
    face.translate(0, 0, 0.026);
    const fp = face.attributes.position,
      uv = [];
    for (let i = 0; i < fp.count; i++) uv.push(fp.getX(i) / k.w + 0.5, fp.getY(i) / k.h + 0.5);
    face.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const bodies = new THREE.InstancedMesh(body, shell, mine.length),
      faces = new THREE.InstancedMesh(
        face,
        new THREE.MeshBasicMaterial({ toneMapped: false, map: picture(name, k) }),
        mine.length,
      );
    const foot =
      name === 'tv'
        ? new THREE.BoxGeometry(0.34, 0.012, 0.16)
        : name === 'laptop'
          ? new THREE.BoxGeometry(k.w, 0.014, 0.34)
          : null;
    const feet = foot && new THREE.InstancedMesh(foot, shell, mine.length);
    if (name === 'laptop') foot?.translate(0, 0, 0.18);
    const necks =
      name === 'tv' && new THREE.InstancedMesh(new THREE.BoxGeometry(0.07, 0.11, 0.02), shell, mine.length);
    mine.forEach((s, i) => faces.setColorAt(i, off));
    // grow 0..1: từng món mọc lên khỏi mặt bàn, gần trước xa sau
    const lay = (grow: number) => {
      mine.forEach((s, i) => {
        const t = THREE.MathUtils.clamp(grow * 1.8 - (s.r / rMax) * 0.8, 0, 1),
          size = Math.max(t * t * (3 - 2 * t), 0.001),
          yaw = Math.atan2(-s.x, 9) * 0.6;
        dummy.scale.setScalar(size);
        dummy.position.set(s.x, k.y * size, s.z);
        dummy.rotation.set(name === 'tv' ? 0 : -0.16, yaw, 0, 'YXZ');
        dummy.updateMatrix();
        bodies.setMatrixAt(i, dummy.matrix);
        faces.setMatrixAt(i, dummy.matrix);
        if (feet) {
          dummy.position.y = 0.01 * size;
          dummy.rotation.set(0, yaw, 0);
          dummy.updateMatrix();
          feet.setMatrixAt(i, dummy.matrix);
        }
        if (necks) {
          dummy.position.y = 0.06 * size;
          dummy.updateMatrix();
          necks.setMatrixAt(i, dummy.matrix);
        }
      });
      for (const m of [bodies, faces, feet, necks]) if (m) m.instanceMatrix.needsUpdate = true;
    };
    lay(1);
    group.add(bodies, faces);
    if (feet) group.add(feet);
    if (necks) group.add(necks);
    parts.push({ mine, faces, lay });
  }
  // sáng dần theo sóng lan tới bán kính reach
  group.userData.set = (reach: number, dark: boolean, grow: number) => {
    if (Math.abs(grow - grown) > 1e-3) {
      grown = grow;
      for (const p of parts) p.lay(grow);
    }
    const key = `${reach.toFixed(2)}${dark}`;
    if (key === shown) return lively;
    shown = key;
    off.set(dark ? '#1b2740' : '#3f4e66');
    for (const { mine, faces } of parts) {
      mine.forEach((s, i) =>
        faces.setColorAt(i, c.copy(off).lerp(lit, THREE.MathUtils.clamp((reach - s.r) * 2.2, 0, 1))),
      );
      if (faces.instanceColor) faces.instanceColor.needsUpdate = true;
    }
    lively = spots.filter((s) => reach - s.r > 0.2).length;
    return lively;
  };
  group.userData.total = spots.length;
  return group;
}

// Đường đo kích thước: mảnh, có vạch chặn hai đầu
export function makeRuler() {
  const group = new THREE.Group(),
    material = new THREE.MeshBasicMaterial({ color: '#101b33', transparent: true, toneMapped: false });
  const bar = (w: number, h: number, d: number, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    return m;
  };
  const t = 0.007,
    k = 0.09;
  const tall = new THREE.Group();
  tall.add(bar(t, 2.07, t, 0, 1.035, 0), bar(k, t, t, 0, 0.004, 0), bar(k, t, t, 0, 2.066, 0));
  tall.position.set(0.78, 0, 0.5);
  const wide = new THREE.Group();
  wide.add(bar(1, t, t, 0, 0, 0), bar(t, t, k, -0.497, 0, 0), bar(t, t, k, 0.497, 0, 0));
  wide.position.set(0, 0.01, 0.8);
  const deep = new THREE.Group();
  deep.add(bar(t, t, 1, 0, 0, 0), bar(k, t, t, 0, 0, -0.497), bar(k, t, t, 0, 0, 0.497));
  deep.position.set(-0.8, 0.01, 0);
  group.add(tall, wide, deep);
  bake(group);
  group.userData = {
    material,
    marks: {
      tall: new THREE.Vector3(0.78, 1.08, 0.5),
      wide: new THREE.Vector3(0, 0, 0.84),
      deep: new THREE.Vector3(-0.84, 0, 0),
    },
  };
  return group;
}

// Căn phòng có cửa sổ: bức tường mọc lên từ mặt bàn, ô cửa mở ra đúng bầu trời phía sau
export function makeRoom() {
  const group = new THREE.Group(),
    cut = [new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.001)];
  const W = 16,
    H = 5.6,
    win = { y: 1.98, w: 2.3, h: 2.3 };
  const std = (
    color: THREE.ColorRepresentation,
    roughness = 0.55,
    extra?: THREE.MeshStandardMaterialParameters,
  ) => new THREE.MeshStandardMaterial({ color, roughness, clippingPlanes: cut, ...extra });
  const put = (w: number, h: number, d: number, m: THREE.Material, x: number, y: number, z: number) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    b.position.set(x, y, z);
    group.add(b);
    return b;
  };
  // tường sáng quanh cửa sổ, tối dần ra góc phòng
  const s = new THREE.Shape(
    [
      [-W / 2, 0],
      [W / 2, 0],
      [W / 2, H],
      [-W / 2, H],
    ].map(([x, y]) => new THREE.Vector2(x, y)),
  );
  s.holes.push(
    new THREE.Path(
      [
        [-1, -1],
        [-1, 1],
        [1, 1],
        [1, -1],
      ].map(([x, y]) => new THREE.Vector2((x * win.w) / 2, win.y + (y * win.h) / 2)),
    ),
  );
  const g = new THREE.ShapeGeometry(s),
    at = g.attributes.position,
    uv = [];
  for (let i = 0; i < at.count; i++) uv.push(at.getX(i) / W + 0.5, at.getY(i) / H);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  const canvas = document.createElement('canvas');
  canvas.width = 800;
  canvas.height = 280;
  const c = pen(canvas);
  c.fillStyle = '#9db4d1';
  c.fillRect(0, 0, 800, 280);
  const light = c.createRadialGradient(400, 280 - win.y * 50, 40, 400, 280 - win.y * 50, 300);
  for (const [t, a] of [
    [0, '#eaf1fa'],
    [0.22, '#d3e0ef'],
    [0.6, '#b3c6de'],
    [1, '#9db4d100'],
  ] as const)
    light.addColorStop(t, a);
  c.fillStyle = light;
  c.fillRect(0, 0, 800, 280);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  group.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ map, toneMapped: false, clippingPlanes: cut })));
  put(W, 0.13, 0.03, std('#f2f5f9'), 0, 0.065, 0.015);
  // cửa lùa hai cánh khung nhôm, chốt ở giữa như căn hộ ở Nhật
  const alu = std('#eef1f5', 0.42, { metalness: 0.12 }),
    side = std('#c9d0d9', 0.5);
  const { w, h, y } = win,
    t = 0.085;
  for (const k of [-1, 1]) {
    put(t, h + t, 0.16, alu, (k * w) / 2, y, 0);
    put(w + t, t, 0.16, alu, 0, y + (k * h) / 2, 0);
  }
  for (const [x, z] of [
    [-w / 4, 0.02],
    [w / 4, -0.035],
  ]) {
    for (const k of [-1, 1]) {
      put(0.055, h - t, 0.04, alu, x + k * (w / 4 - 0.02), y, z);
      put(w / 2 - 0.02, 0.055, 0.04, alu, x, y + k * (h / 2 - 0.065), z);
    }
  }
  put(0.05, 0.16, 0.05, side, 0.005, y - 0.06, 0.06);
  put(0.12, 0.045, 0.045, side, 0.05, y + 0.02, 0.085);
  put(w + 0.36, 0.05, 0.26, alu, 0, y - h / 2 - 0.07, 0.1); // bậu cửa
  // rèm vén hai bên
  put(w + 1.5, 0.045, 0.045, side, 0, y + h / 2 + 0.36, 0.2);
  const cloth = std('#fbf7ef', 0.92, { side: THREE.DoubleSide });
  for (const k of [-1, 1]) {
    const f = new THREE.PlaneGeometry(0.62, h + 0.9, 90, 1),
      p = f.attributes.position;
    for (let i = 0; i < p.count; i++) p.setZ(i, 0.05 * Math.sin((p.getX(i) / 0.62 + 0.5) * Math.PI * 15));
    f.computeVertexNormals();
    const m = new THREE.Mesh(f, cloth);
    m.position.set(k * (w / 2 + 0.3), y - 0.09, 0.2);
    group.add(m);
  }
  bake(group);
  group.userData.set = (k: number) => {
    group.visible = k > 0.004;
    group.position.y = -(1 - k) * (H - 0.6);
  };
  return group;
}

/** Chữ trên màn điện thoại (vẽ vào hình) — theo ngôn ngữ của khách. Mỗi tin nhắn hai dòng ngắn cho vừa bong bóng. */
export type PhoneText = {
  scan: string;
  joined: string;
  mom: string;
  input: string;
  chatL13: string[][];
  chatDock: string[][];
};

/** Phông và cỡ chữ khung chat của ngôn ngữ đang hiện (`type.ts`). */
export type PhoneType = { family: string; chat: number; lift?: number };

/** Mỗi hình có mấy bước: quét mã (chưa / đã vào mạng), cuộc gọi (một hình), khung chat (hỏi, đang gõ, trả lời, cảm ơn). */
const STEPS: Record<number, number> = { [PIC.scan]: 2, [PIC.call]: 1, [PIC.chatL13]: 4, [PIC.chatDock]: 4 };
/** Điểm thiết kế 660 × 1410; vẽ nhỏ hơn cho nhẹ — điện thoại trên màn rộng nhất khoảng 350 px. */
const PHONE_SCALE = 0.75;

// Điện thoại của khách. Màn hình đổi theo cảnh: khung ngắm quét mã, cuộc gọi video, khung chat với cửa hàng. Mọi hình của kịch bản (`pics`)
// vẽ sẵn lúc dựng trang, lúc cuộn chỉ đổi tấm hình.
export function makePhone(
  logo: CanvasImageSource | null,
  words: PhoneText,
  type: PhoneType,
  pics: readonly number[],
) {
  const group = new THREE.Group();
  const frame = new THREE.MeshStandardMaterial({ color: '#8f98a6', roughness: 0.3, metalness: 0.85 });
  const body = slab(71.5, 147, 8, 11.5, 2.4, 1.4, frame);
  bake(body);
  group.add(body);
  const glass = new THREE.Mesh(
    shape(outlineRound(68, 143.4, 9.6, 14)),
    new THREE.MeshPhysicalMaterial({
      color: '#020304',
      roughness: 0.16,
      clearcoat: 0.2,
      specularIntensity: 0.4,
    }),
  );
  glass.position.z = 4.04;
  group.add(glass);
  const o = outlineRound(65.4, 139.8, 8.4, 14),
    g = shape(o),
    p = g.attributes.position,
    uv = [];
  for (let i = 0; i < p.count; i++) uv.push(p.getX(i) / 65.4 + 0.5, p.getY(i) / 139.8 + 0.5);
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));

  let c: CanvasRenderingContext2D;
  const paper = (draw: () => void) => {
    const canvas = document.createElement('canvas');
    canvas.width = 660 * PHONE_SCALE;
    canvas.height = Math.round(1410 * PHONE_SCALE);
    c = pen(canvas);
    c.scale(PHONE_SCALE, PHONE_SCALE);
    draw();
    const map = new THREE.CanvasTexture(canvas);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 8;
    return map;
  };
  const say = (
    s: string,
    x: number,
    y: number,
    size: number,
    weight = 600,
    color = '#fff',
    align: CanvasTextAlign = 'left',
  ) => {
    c.font = `${weight} ${size}px ${type.family}`;
    c.textAlign = align;
    c.fillStyle = color;
    c.fillText(s, x, y);
  };
  /** Cỡ chữ lớn nhất (tới `size`) để mọi dòng vừa bề ngang `room` — ngôn ngữ có chữ dài thì nhỏ lại. */
  const fit = (list: readonly string[], room: number, size: number, weight: number) => {
    c.font = `${weight} ${size}px ${type.family}`;
    return Math.min(size, (size * room) / Math.max(...list.map((s) => c.measureText(s).width)));
  };
  /** Các dòng của một bong bóng. */
  const lines = (list: string[], x: number, y: number, room: number, color: string) => {
    const size = fit(list, room, type.chat, 500);
    list.forEach((s, i) => say(s, x, y - (type.lift ?? 0) + i * 74, size, 500, color));
  };
  const slabOf = (x: number, y: number, w: number, h: number, r: number | number[], fill: string) => {
    c.fillStyle = fill;
    c.beginPath();
    c.roundRect(x, y, w, h, r);
    c.fill();
  };
  const top = (time: string, color: string) => {
    say(time, 66, 92, 34, 600, color);
    slabOf(240, 44, 180, 52, 26, '#000');
  };

  function scan(joined: boolean) {
    const bg = c.createLinearGradient(0, 0, 0, 1410);
    bg.addColorStop(0, '#3a4a5e');
    bg.addColorStop(0.5, '#6d8197');
    bg.addColorStop(1, '#2c3846');
    c.fillStyle = bg;
    c.fillRect(0, 0, 660, 1410);
    c.fillStyle = '#000';
    c.fillRect(0, 0, 660, 150);
    c.fillRect(0, 1130, 660, 280);
    // thân DOCK trong khung ngắm
    slabOf(-150, 380, 960, 500, 90, '#15181d');
    slabOf(62, 446, 536, 368, 30, '#05070a');
    const n = QR.length,
      cell = 10,
      size = cell * (n + 4),
      x = 330 - size / 2,
      y = 630 - size / 2;
    c.fillStyle = '#fff';
    c.fillRect(x, y, size, size);
    c.fillStyle = '#000';
    QR.forEach((row, j) => {
      for (let i = 0; i < n; i++)
        if (row[i] === '1') c.fillRect(x + (i + 2) * cell, y + (j + 2) * cell, cell, cell);
    });
    c.strokeStyle = '#ffd43a';
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    const a = x - 26,
      b = y - 26,
      e = size + 52,
      l = 60;
    for (const [px, py, dx, dy] of [
      [a, b, 1, 1],
      [a + e, b, -1, 1],
      [a, b + e, 1, -1],
      [a + e, b + e, -1, -1],
    ]) {
      c.beginPath();
      c.moveTo(px + dx * l, py);
      c.lineTo(px, py);
      c.lineTo(px, py + dy * l);
      c.stroke();
    }
    slabOf(90, 960, 480, 104, 52, joined ? '#1fa971' : '#ffd43a');
    const label = joined ? words.joined : words.scan;
    say(label, 330, 1027, fit([label], 420, 42, 700), 700, joined ? '#fff' : '#14181f', 'center');
    c.fillStyle = '#fff';
    c.beginPath();
    c.arc(330, 1258, 62, 0, 7);
    c.fill();
    c.lineWidth = 7;
    c.strokeStyle = '#fff';
    c.beginPath();
    c.arc(330, 1258, 78, 0, 7);
    c.stroke();
    top('7:40', '#fff');
  }

  // Cuộc gọi về nhà
  function atHome() {
    const m = c,
      fill = (color: string, f: () => void) => {
        m.fillStyle = color;
        m.beginPath();
        f();
        m.fill();
      },
      oval = (x: number, y: number, a: number, b: number, color: string, r = 0) =>
        fill(color, () => m.ellipse(x, y, a, b, r, 0, 7));
    const wall = m.createLinearGradient(0, 0, 0, 1410);
    wall.addColorStop(0, '#ffe7bf');
    wall.addColorStop(1, '#f3bd84');
    m.fillStyle = wall;
    m.fillRect(0, 0, 660, 1410);
    // cửa sổ nhìn ra vườn, chậu cây
    fill('#fff', () => m.roundRect(42, 330, 236, 300, 14));
    fill('#a8dcff', () => m.rect(60, 348, 200, 264));
    fill('#6cc58a', () => {
      m.moveTo(60, 612);
      m.lineTo(60, 540);
      m.quadraticCurveTo(130, 480, 260, 560);
      m.lineTo(260, 612);
    });
    fill('#fff', () => m.rect(154, 348, 12, 264));
    for (const [x, y, r] of [
      [560, 560, -0.5],
      [600, 540, 0.1],
      [530, 610, -1],
      [630, 600, 0.7],
    ])
      oval(x, y, 24, 78, '#3f9a63', r);
    fill('#c96a3c', () => {
      m.moveTo(530, 660);
      m.lineTo(650, 660);
      m.lineTo(632, 770);
      m.lineTo(548, 770);
    });
    // mẹ
    oval(330, 452, 78, 70, '#2f2320');
    oval(330, 668, 186, 196, '#2f2320');
    fill('#a92f63', () => {
      m.moveTo(24, 1410);
      m.bezierCurveTo(30, 1090, 190, 1010, 330, 1010);
      m.bezierCurveTo(470, 1010, 630, 1090, 636, 1410);
    });
    fill('#e8ae86', () => {
      m.moveTo(268, 880);
      m.lineTo(392, 880);
      m.lineTo(404, 1020);
      m.quadraticCurveTo(330, 1130, 256, 1020);
    });
    for (const [x, y] of [
      [130, 1210],
      [230, 1290],
      [420, 1270],
      [530, 1200],
      [330, 1370],
      [160, 1360],
      [500, 1350],
    ]) {
      for (let i = 0; i < 5; i++)
        oval(x + 15 * Math.cos(i * 1.257), y + 15 * Math.sin(i * 1.257), 10, 10, '#f3a9c3');
      oval(x, y, 7, 7, '#ffe08a');
    }
    oval(330, 726, 150, 182, '#f7caa3');
    fill('#2f2320', () => {
      m.moveTo(176, 730);
      m.bezierCurveTo(176, 540, 270, 520, 330, 524);
      m.bezierCurveTo(300, 590, 230, 620, 196, 700);
    });
    fill('#2f2320', () => {
      m.moveTo(484, 730);
      m.bezierCurveTo(484, 540, 390, 520, 330, 524);
      m.bezierCurveTo(360, 590, 430, 620, 464, 700);
    });
    m.lineCap = 'round';
    m.strokeStyle = '#3a2a26';
    m.lineWidth = 11;
    for (const x of [266, 394]) {
      m.beginPath();
      m.arc(x, 742, 30, Math.PI * 1.12, Math.PI * 1.88);
      m.stroke();
    }
    m.lineWidth = 8;
    for (const [x, k] of [
      [266, -1],
      [394, 1],
    ]) {
      m.beginPath();
      m.moveTo(x - 32, 682 + (k < 0 ? 6 : 0));
      m.quadraticCurveTo(x, 664, x + 32, 682 + (k > 0 ? 6 : 0));
      m.stroke();
    }
    m.lineWidth = 7;
    m.strokeStyle = '#d2906a';
    m.beginPath();
    m.arc(330, 776, 16, 0.25, Math.PI - 0.25);
    m.stroke();
    oval(234, 796, 34, 22, '#f29a86aa');
    oval(426, 796, 34, 22, '#f29a86aa');
    fill('#b43a3a', () => {
      m.moveTo(268, 816);
      m.quadraticCurveTo(330, 836, 392, 816);
      m.quadraticCurveTo(382, 880, 330, 880);
      m.quadraticCurveTo(278, 880, 268, 816);
    });
    fill('#fff', () => {
      m.moveTo(280, 821);
      m.quadraticCurveTo(330, 836, 380, 821);
      m.quadraticCurveTo(330, 852, 280, 821);
    });
    for (const x of [180, 480]) oval(x, 806, 8, 8, '#ffcf5a');
    // ô nhỏ: mình
    m.save();
    m.beginPath();
    m.roundRect(440, 180, 176, 250, 28);
    m.clip();
    m.fillStyle = '#7fbcf7';
    m.fillRect(440, 180, 176, 250);
    oval(528, 460, 84, 100, '#1e63d0');
    oval(528, 300, 58, 66, '#241a18');
    oval(528, 318, 46, 56, '#f2c197');
    fill('#241a18', () => {
      m.moveTo(480, 306);
      m.quadraticCurveTo(500, 250, 576, 306);
      m.quadraticCurveTo(560, 236, 516, 238);
      m.quadraticCurveTo(476, 244, 480, 306);
    });
    m.lineWidth = 6;
    m.strokeStyle = '#3a2a26';
    for (const x of [510, 546]) {
      m.beginPath();
      m.arc(x, 322, 8, Math.PI * 1.1, Math.PI * 1.9);
      m.stroke();
    }
    m.beginPath();
    m.arc(528, 336, 14, 0.3, Math.PI - 0.3);
    m.stroke();
    m.restore();
    m.lineWidth = 6;
    m.strokeStyle = '#ffffffdd';
    m.beginPath();
    m.roundRect(440, 180, 176, 250, 28);
    m.stroke();
  }
  function call() {
    atHome();
    const shade = c.createLinearGradient(0, 1040, 0, 1410);
    shade.addColorStop(0, 'rgba(12,16,28,0)');
    shade.addColorStop(1, 'rgba(12,16,28,.62)');
    c.fillStyle = shade;
    c.fillRect(0, 1040, 660, 370);
    const veil = c.createLinearGradient(0, 0, 0, 300);
    veil.addColorStop(0, 'rgba(12,16,28,.5)');
    veil.addColorStop(1, 'rgba(12,16,28,0)');
    c.fillStyle = veil;
    c.fillRect(0, 0, 660, 300);
    say(words.mom, 52, 232, fit([words.mom], 368, 92, 700), 700);
    c.lineCap = 'round';
    c.lineJoin = 'round';
    for (const [x, kind] of [
      [132, 'mic'],
      [330, 'cam'],
      [528, 'end'],
    ] as const) {
      c.fillStyle = kind === 'end' ? '#e5484d' : 'rgba(255,255,255,.3)';
      c.beginPath();
      c.arc(x, 1254, 72, 0, 7);
      c.fill();
      c.strokeStyle = '#fff';
      c.lineWidth = 9;
      if (kind === 'mic') {
        c.strokeRect(x - 1, 1228, 2, 22);
        c.lineWidth = 26;
        c.beginPath();
        c.moveTo(x, 1226);
        c.lineTo(x, 1250);
        c.stroke();
        c.lineWidth = 8;
        c.beginPath();
        c.arc(x, 1250, 27, 0.15, Math.PI - 0.15);
        c.moveTo(x, 1278);
        c.lineTo(x, 1292);
        c.stroke();
      }
      if (kind === 'cam') {
        slabOf(x - 36, 1232, 48, 44, 10, '#fff');
        c.beginPath();
        c.moveTo(x + 18, 1250);
        c.lineTo(x + 36, 1238);
        c.lineTo(x + 36, 1270);
        c.lineTo(x + 18, 1258);
        c.closePath();
        c.fill();
      }
      if (kind === 'end') {
        c.lineWidth = 17;
        c.beginPath();
        c.arc(x, 1292, 46, Math.PI * 1.22, Math.PI * 1.78);
        c.stroke();
      }
    }
    top('10:20', '#fff');
  }

  // Hỏi cửa hàng ngay trong app SKY MOBILE bằng tiếng mẹ đẻ
  function chat(which: 'chatL13' | 'chatDock', step: number) {
    const [a, b, d] = words[which];
    c.fillStyle = '#eaf1fb';
    c.fillRect(0, 0, 660, 1410);
    c.fillStyle = '#fff';
    c.fillRect(0, 0, 660, 240);
    c.strokeStyle = '#1e63d0';
    c.lineWidth = 9;
    c.lineCap = 'round';
    c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(62, 150);
    c.lineTo(40, 176);
    c.lineTo(62, 202);
    c.stroke();
    c.fillStyle = '#eaf1fb';
    c.beginPath();
    c.arc(142, 176, 48, 0, 7);
    c.fill();
    if (logo) c.drawImage(logo, 106, 140, 72, 72);
    say('SKY MOBILE', 210, 195, 54, 700, '#101b33');
    const mine = (y: number, list: string[]) => {
      slabOf(100, y, 528, 178, [40, 40, 10, 40], '#1e63d0');
      lines(list, 138, y + 78, 456, '#fff');
    };
    mine(300, a);
    if (step === 1) {
      slabOf(32, 524, 220, 108, 54, '#fff');
      for (const x of [94, 142, 190]) {
        c.fillStyle = '#8a94a8';
        c.beginPath();
        c.arc(x, 578, 14, 0, 7);
        c.fill();
      }
    }
    if (step >= 2) {
      slabOf(32, 524, 540, 178, [40, 40, 40, 10], '#fff');
      lines(b, 70, 602, 468, '#101b33');
    }
    if (step >= 3) mine(748, d);
    slabOf(36, 1240, 486, 96, 48, '#fff');
    say(words.input, 76, 1303, fit([words.input], 410, 42, 500), 500, '#8a94a8');
    c.fillStyle = '#1e63d0';
    c.beginPath();
    c.arc(576, 1288, 48, 0, 7);
    c.fill();
    c.fillStyle = '#fff';
    c.beginPath();
    c.moveTo(556, 1266);
    c.lineTo(602, 1288);
    c.lineTo(556, 1310);
    c.lineTo(564, 1288);
    c.closePath();
    c.fill();
    top(which === 'chatL13' ? '16:40' : '19:40', '#101b33');
  }

  const maps = new Map<string, THREE.CanvasTexture>();
  for (const pic of pics)
    for (let step = 0; step < STEPS[pic]; step++)
      maps.set(
        `${pic}:${step}`,
        paper(() => {
          if (pic === PIC.scan) scan(step > 0);
          else if (pic === PIC.call) call();
          else chat(pic === PIC.chatL13 ? 'chatL13' : 'chatDock', step);
        }),
      );
  const material = new THREE.MeshBasicMaterial({ map: maps.get(`${pics[0]}:0`), toneMapped: false });
  const screen = new THREE.Mesh(g, material);
  screen.position.z = 4.1;
  group.add(screen);
  /** level 0..1: hình đang ở bước nào. */
  group.userData.set = (pic: number, level: number) => {
    const steps = STEPS[pic] ?? 1;
    const step =
      steps === 4
        ? level < 0.18
          ? 0
          : level < 0.5
            ? 1
            : level < 0.84
              ? 2
              : 3
        : Math.min(+(level > 0.5), steps - 1);
    material.map = maps.get(`${pic}:${step}`) ?? material.map;
  };
  group.userData.maps = [...maps.values()];
  return group;
}
