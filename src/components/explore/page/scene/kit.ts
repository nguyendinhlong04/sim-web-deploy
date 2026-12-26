// Bộ dụng cụ dựng hình: mọi kích thước trong mô hình tính bằng milimét.
import * as THREE from 'three';

export type Vec3 = [number, number, number];

// Ngữ cảnh vẽ 2D (mọi trình duyệt chạy được WebGL đều có).
export function pen(canvas: HTMLCanvasElement) {
  const c = canvas.getContext('2d') as CanvasRenderingContext2D;
  // WebView cũ (Chrome < 99) chưa có roundRect: vẽ bằng cung tròn, một bán kính chung hoặc bốn góc
  c.roundRect ??= (x: number, y: number, w: number, h: number, radii = 0) => {
    const list = (Array.isArray(radii) ? radii : [radii]) as number[],
      cap = Math.min(w, h) / 2;
    const [a, b, d, e] = [0, 1, 2, 3].map((i) => Math.min(list[i] ?? list[i - 2] ?? list[0] ?? 0, cap));
    c.moveTo(x + a, y);
    c.arcTo(x + w, y, x + w, y + h, b);
    c.arcTo(x + w, y + h, x, y + h, d);
    c.arcTo(x, y + h, x, y, e);
    c.arcTo(x, y, x + w, y, a);
    c.closePath();
  };
  return c;
}

const signPow = (v: number, p: number) => Math.sign(v) * Math.abs(v) ** p;

// Điểm trên đường "vuông bo tròn" |x/a|^n + |z/b|^n = 1, kèm pháp tuyến ngoài.
export function squircle(t: number, a: number, b: number, n: number) {
  const x = a * signPow(Math.cos(t), 2 / n),
    z = b * signPow(Math.sin(t), 2 / n);
  const nx = signPow(x / a, n - 1) / a,
    nz = signPow(z / b, n - 1) / b;
  const l = Math.hypot(nx, nz) || 1;
  return [x, z, nx / l, nz / l];
}

export function mesh(pos: number[], nor: number[], idx: number[], material: THREE.Material, uv?: number[]) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  if (uv) g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return new THREE.Mesh(g, material);
}

// Thân trụ theo mặt cắt vuông bo tròn. rows: [y, thụt vào, pháp tuyến ngang, pháp tuyến dọc].
export function loft(
  angles: number[],
  rows: number[][],
  half: number,
  n: number,
  material: THREE.Material,
  skip?: (x: number, y: number, z: number) => boolean,
) {
  const pos = [],
    nor = [],
    idx = [],
    w = angles.length;
  for (const [y, inset, nr, ny] of rows)
    for (const t of angles) {
      const r = Math.max(half - inset, 0.001);
      const [x, z, nx, nz] = squircle(t, r, r, n);
      pos.push(x, y, z);
      nor.push(nx * nr, ny, nz * nr);
    }
  for (let j = 0; j < rows.length - 1; j++)
    for (let i = 0; i < w - 1; i++) {
      const a = j * w + i,
        b = a + 1,
        c = a + w,
        d = c + 1;
      if (skip) {
        const x = (pos[a * 3] + pos[b * 3]) / 2,
          z = (pos[a * 3 + 2] + pos[b * 3 + 2]) / 2;
        if (skip(x, (rows[j][0] + rows[j + 1][0]) / 2, z)) continue;
      }
      idx.push(a, c, b, b, c, d);
    }
  return mesh(pos, nor, idx, material);
}

export const turn = (count: number) => Array.from({ length: count + 1 }, (_, i) => (i / count) * Math.PI * 2);

// Góc bo tròn của mép: từ hướng (nr0, ny0) sang (nr1, ny1) quanh tâm (y, thụt vào).
export function fillet(yc: number, ic: number, r: number, from: number, to: number, steps = 5) {
  return Array.from({ length: steps + 1 }, (_, i) => {
    const a = from + ((to - from) * i) / steps;
    return [yc + r * Math.sin(a), ic - r * Math.cos(a), Math.cos(a), Math.sin(a)];
  });
}

// Đường viền phẳng: hình tròn, viên thuốc, chữ nhật bo góc — trả về [x, y, nx, ny]
export function outlineRound(w: number, h: number, r: number, seg = 10) {
  const out = [],
    hx = w / 2 - r,
    hy = h / 2 - r;
  const corner = [
    [hx, hy, 0],
    [-hx, hy, 1],
    [-hx, -hy, 2],
    [hx, -hy, 3],
  ];
  for (const [cx, cy, q] of corner)
    for (let i = 0; i <= seg; i++) {
      const a = ((q + i / seg) * Math.PI) / 2,
        c = Math.cos(a),
        s = Math.sin(a);
      out.push([cx + r * c, cy + r * s, c, s]);
    }
  return out;
}

// Rãnh khắc nông: hai dải mảnh nghiêng ngược nhau nên bắt sáng như rãnh thật.
export function groove(outline: number[][], width: number, material: THREE.Material, tilt = 1.1) {
  const pos = [],
    nor = [],
    idx = [],
    n = outline.length;
  const lz = 1 / Math.hypot(1, tilt);
  for (const s of [-1, 1])
    for (const e of [0, 1])
      for (const [x, y, nx, ny] of outline) {
        const off = s * e * width;
        pos.push(x + nx * off, y + ny * off, 0);
        nor.push(-s * nx * tilt * lz, -s * ny * tilt * lz, lz);
      }
  for (const base of [0, 2])
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n,
        a = base * n + i,
        b = base * n + j,
        c = a + n,
        d = b + n;
      idx.push(...(base === 0 ? [a, b, c, b, d, c] : [a, c, b, b, c, d]));
    }
  const m = mesh(pos, nor, idx, material);
  m.position.z = 0.03;
  return m;
}

export function shape(outline: number[][], holes: number[][][] = []) {
  const s = new THREE.Shape(outline.map(([x, y]) => new THREE.Vector2(x, y)));
  for (const h of holes) s.holes.push(new THREE.Path(h.map(([x, y]) => new THREE.Vector2(x, y))));
  return new THREE.ShapeGeometry(s);
}

// Tấm phiến bo tròn mọi cạnh (thân máy DOCK). edge: bề rộng mép cong, flat: nửa dải phẳng ở cạnh bên.
export function slab(
  w: number,
  h: number,
  d: number,
  r: number,
  edge: number,
  flat: number,
  material: THREE.Material,
) {
  const outline = outlineRound(w, h, r, 14),
    pos = [],
    nor = [],
    idx = [],
    n = outline.length,
    p = 2.35;
  const c = d / 2 - flat,
    rows = [];
  for (let i = 0; i <= 12; i++) {
    const a = (i / 12) * Math.PI * 0.5;
    const X = Math.sin(a) ** (2 / p),
      Z = Math.cos(a) ** (2 / p);
    const gx = X ** (p - 1) / edge,
      gz = Z ** (p - 1) / c,
      l = Math.hypot(gx, gz);
    rows.push([edge * (1 - X), flat + c * Z, gx / l, gz / l]);
  }
  const all = [
    ...rows,
    ...rows
      .slice()
      .reverse()
      .map(([i, z, a, b]) => [i, -z, a, -b]),
  ];
  for (const [inset, z, nr, nz] of all)
    for (const [x, y, nx, ny] of outline) {
      pos.push(x - nx * inset, y - ny * inset, z);
      nor.push(nx * nr, ny * nr, nz);
    }
  for (let j = 0; j < all.length - 1; j++)
    for (let i = 0; i < n; i++) {
      const k = (i + 1) % n,
        a = j * n + i,
        b = j * n + k,
        e = a + n,
        f = b + n;
      idx.push(a, e, b, b, e, f);
    }
  const group = new THREE.Group();
  group.add(mesh(pos, nor, idx, material));
  const face = shape(outline.map(([x, y, nx, ny]) => [x - nx * edge, y - ny * edge]));
  const front = new THREE.Mesh(face, material),
    back = new THREE.Mesh(face, material);
  front.position.z = d / 2;
  back.position.z = -d / 2;
  back.rotation.y = Math.PI;
  group.add(front, back);
  return group;
}

/**
 * Gộp các khối đứng yên cùng chất liệu thành một khối: mỗi khung hình vẽ vài lần thay cho hàng chục lần. `live`: nhánh còn chuyển động hoặc
 * đổi màu riêng, để nguyên (gộp trong lòng nhánh đó thì gọi riêng).
 */
export function bake(root: THREE.Object3D, live: readonly THREE.Object3D[] = []) {
  root.updateMatrixWorld(true);
  const home = root.matrixWorld.clone().invert();
  const found = new Map<string, THREE.Mesh[]>();
  const walk = (o: THREE.Object3D) => {
    if (live.includes(o)) return;
    if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh) && !Array.isArray(o.material)) {
      const key = `${(o.material as THREE.Material).uuid}:${o.renderOrder}`;
      found.set(key, [...(found.get(key) ?? []), o]);
    }
    o.children.forEach(walk);
  };
  root.children.forEach(walk);
  const v = new THREE.Vector3();
  const matrix = new THREE.Matrix4();
  const normals = new THREE.Matrix3();
  for (const list of found.values()) {
    if (list.length < 2) continue;
    const pos: number[] = [],
      nor: number[] = [],
      uv: number[] = [],
      idx: number[] = [];
    for (const m of list) {
      const { position, normal, uv: map } = m.geometry.attributes;
      const base = pos.length / 3;
      matrix.multiplyMatrices(home, m.matrixWorld);
      normals.getNormalMatrix(matrix);
      for (let i = 0; i < position.count; i++) {
        v.fromBufferAttribute(position, i).applyMatrix4(matrix);
        pos.push(v.x, v.y, v.z);
        v.fromBufferAttribute(normal, i).applyMatrix3(normals).normalize();
        nor.push(v.x, v.y, v.z);
        uv.push(map ? map.getX(i) : 0, map ? map.getY(i) : 0);
      }
      const index = m.geometry.index;
      const count = index ? index.count : position.count;
      const flip = matrix.determinant() < 0;
      for (let i = 0; i < count; i += 3) {
        const [a, b, c] = [0, 1, 2].map((k) => base + (index ? index.getX(i + k) : i + k));
        idx.push(a, flip ? c : b, flip ? b : c);
      }
    }
    const one = mesh(pos, nor, idx, list[0].material as THREE.Material, uv);
    one.renderOrder = list[0].renderOrder;
    root.add(one);
    for (const m of list) m.removeFromParent();
  }
}

/**
 * Viền sáng quanh một bộ phận ("Cận cảnh"). Là khối nằm trên chính mặt máy nên luôn ôm đúng chỗ dù máy quay đang ở đâu, và tự khuất khi mặt
 * đó quay đi. `set(0..1)`: hiện dần, co về đúng cỡ.
 */
export function halo(w: number, h: number, r: number) {
  const group = new THREE.Group();
  const flat = (color: string, inner: number, outer: number, order: number) => {
    const ring = (d: number, seg = 14) => outlineRound(w + 2 * d, h + 2 * d, Math.max(r + d, 0.01), seg);
    const m = new THREE.Mesh(
      shape(ring(outer), [ring(inner).reverse()]),
      new THREE.MeshBasicMaterial({ color, transparent: true, depthWrite: false, toneMapped: false }),
    );
    m.renderOrder = order;
    group.add(m);
    return m.material;
  };
  const paint = [flat('#ffffff', -0.42, 1.04, 6), flat('#1e63d0', -0.06, 0.68, 7)];
  group.userData.set = (k: number) => {
    group.visible = k > 0.01;
    for (const m of paint) m.opacity = k;
    group.scale.setScalar(1.14 - 0.14 * k);
  };
  group.userData.set(0);
  return group;
}

// Miếng in chữ: vẽ bằng canvas theo mm, gốc ở giữa, trục y hướng lên.
export function print(
  w: number,
  h: number,
  density: number,
  draw: (c: CanvasRenderingContext2D) => void,
  options: THREE.MeshStandardMaterialParameters = {},
) {
  const c = document.createElement('canvas');
  c.width = Math.round(w * density);
  c.height = Math.round(h * density);
  const ctx = pen(c);
  ctx.translate(c.width / 2, c.height / 2);
  ctx.scale(density, density);
  draw(ctx);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshStandardMaterial({
      map,
      transparent: true,
      depthWrite: false,
      roughness: 0.6,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
      ...options,
    }),
  );
  m.renderOrder = 2;
  return m;
}

type TextStyle = {
  font?: string;
  weight?: number;
  style?: string;
  color?: string;
  align?: CanvasTextAlign;
  space?: number;
};

export function text(
  ctx: CanvasRenderingContext2D,
  s: string,
  x: number,
  y: number,
  size: number,
  {
    font = '"Be Vietnam Pro"',
    weight = 500,
    style = '',
    color = '#73777c',
    align = 'center',
    space = 0,
  }: TextStyle = {},
) {
  ctx.font = `${style} ${weight} ${size}px ${font}, sans-serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillStyle = color;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${space}px`;
  ctx.fillText(s, x, -y);
  return ctx.measureText(s).width;
}

// Tên máy kiểu "Speed Wi-Fi HOME [5G] L13" — chữ nghiêng hẹp, ô 5G đảo màu.
export function wordmark(
  ctx: CanvasRenderingContext2D,
  before: string,
  after: string,
  x: number,
  y: number,
  size: number,
  color: string,
  ground: string,
) {
  const f: TextStyle = { font: '"Asap Condensed"', weight: 500, style: 'italic', color, align: 'left' };
  ctx.font = `italic 500 ${size}px "Asap Condensed", sans-serif`;
  const gap = size * 0.24,
    a = ctx.measureText(before).width,
    g = ctx.measureText('5G').width,
    b = after ? ctx.measureText(after).width : 0;
  const box = g + size * 0.34,
    total = a + gap + box + (after ? gap + b : 0);
  let cx = x - total / 2;
  text(ctx, before, cx, y, size, f);
  cx += a + gap;
  ctx.fillStyle = color;
  ctx.beginPath();
  const top = -y - size * 0.82,
    bottom = -y + size * 0.13,
    lean = size * 0.14;
  ctx.moveTo(cx + lean, top);
  ctx.lineTo(cx + box + lean * 0.4, top);
  ctx.lineTo(cx + box - lean, bottom);
  ctx.lineTo(cx - lean * 0.4, bottom);
  ctx.closePath();
  ctx.fill();
  text(ctx, '5G', cx + size * 0.15, y, size, { ...f, color: ground, weight: 600 });
  if (after) text(ctx, after, cx + box + gap, y, size, f);
}

let glowMap: THREE.DataTexture | undefined;
export function glow(size: number, additive = true) {
  if (!glowMap) {
    const n = 64,
      data = new Uint8Array(n * n * 4);
    for (let i = 0; i < n * n; i++) {
      const x = (((i % n) + 0.5) / n) * 2 - 1,
        y = ((Math.floor(i / n) + 0.5) / n) * 2 - 1;
      const r = Math.min(Math.hypot(x, y), 1),
        v = (1 - r) ** 2.6;
      data.set([255, 255, 255, Math.round(v * 255)], i * 4);
    }
    glowMap = new THREE.DataTexture(data, n, n);
    glowMap.needsUpdate = true;
  }
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(size, size),
    new THREE.MeshBasicMaterial({
      map: glowMap,
      transparent: true,
      depthWrite: false,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      toneMapped: false,
    }),
  );
  m.renderOrder = 4;
  return m;
}

export type LampSet = (color: string, level: number) => void;

// Đèn báo: mặt kính nhỏ + quầng sáng. set(màu, độ sáng 0..1)
export function lamp(radius: number, size: number, off = '#c9cdd0', additive = false) {
  const group = new THREE.Group();
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 24),
    new THREE.MeshBasicMaterial({ toneMapped: false }),
  );
  const halo = glow(size, additive);
  lens.position.z = 0.06;
  lens.renderOrder = 3;
  halo.position.z = 0.4;
  group.add(lens, halo);
  const dark = new THREE.Color(off),
    lit = new THREE.Color();
  group.userData.set = (color: string, level: number) => {
    lit.set(color);
    lens.material.color.copy(dark).lerp(lit, Math.min(level * 1.4, 1));
    halo.material.color.copy(lit);
    halo.material.opacity = level * (additive ? 1 : 0.55);
    halo.visible = level > 0.01;
  };
  // ban đêm quầng sáng rực hơn
  group.userData.night = (dark: number) => {
    const b = dark || additive ? THREE.AdditiveBlending : THREE.NormalBlending;
    if (halo.material.blending !== b) {
      halo.material.blending = b;
      halo.material.needsUpdate = true;
    }
  };
  group.userData.set('#35d07f', 0);
  return group;
}

export function tube(points: Vec3[], radius: number, material: THREE.Material, segments = 90) {
  const curve = new THREE.CatmullRomCurve3(
    points.map((p) => new THREE.Vector3(...p)),
    false,
    'centripetal',
  );
  return new THREE.Mesh(new THREE.TubeGeometry(curve, segments, radius, 12), material);
}

/** Dây nguồn / dây LAN: tan dần vào nền ở đầu xa — xoay máy tới góc nào cũng không thấy sợi dây đứt giữa chừng. */
export function cord() {
  const n = 64;
  const fade = new Uint8Array(n * 4);
  for (let i = 0; i < n; i++) {
    const t = Math.min(Math.max((i / (n - 1) - 0.34) / 0.44, 0), 1);
    fade.fill(Math.round(255 * (1 - t * t * (3 - 2 * t))), i * 4, i * 4 + 4);
  }
  const alphaMap = new THREE.DataTexture(fade, n, 1);
  alphaMap.magFilter = alphaMap.minFilter = THREE.LinearFilter;
  alphaMap.needsUpdate = true;
  return new THREE.MeshStandardMaterial({ color: '#e9ebec', roughness: 0.5, transparent: true, alphaMap });
}

export const cylinder = (
  r1: number,
  r2: number,
  h: number,
  material: THREE.Material,
  seg = 32,
  open = false,
) => {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(r1, r2, h, seg, 1, open), material);
  m.rotation.x = Math.PI / 2; // trục dọc theo z
  return m;
};
export const box = <M extends THREE.Material>(
  w: number,
  h: number,
  d: number,
  material: M,
  x = 0,
  y = 0,
  z = 0,
) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
  m.position.set(x, y, z);
  return m;
};
