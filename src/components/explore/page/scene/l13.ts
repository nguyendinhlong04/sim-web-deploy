// Speed Wi-Fi HOME 5G L13 — 100 × 207 × 100 mm. Gốc toạ độ ở giữa đáy, mặt có đèn quay về +z.
import * as THREE from 'three';
import {
  bake,
  box,
  cord,
  cylinder,
  fillet,
  groove,
  lamp,
  loft,
  outlineRound,
  print,
  shape,
  squircle,
  text,
  tube,
  turn,
  type LampSet,
  wordmark,
} from './kit';

const N = 3.1; // độ "vuông" của mặt cắt, đo từ ảnh chụp

export function makeL13() {
  const std = (color: string, roughness: number, extra?: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const white = new THREE.MeshPhysicalMaterial({
    color: '#f2f3f3',
    roughness: 0.44,
    clearcoat: 0.2,
    clearcoatRoughness: 0.45,
  });
  const seam = std('#aeb3b8', 0.6);
  const rim = std('#a4a9b0', 0.36, { metalness: 0.12 });
  const recess = std('#5b6067', 0.5);
  const dark = std('#15171a', 0.7);
  const plastic = std('#2a2c2f', 0.55);
  const metal = std('#c9ccd0', 0.26, { metalness: 0.95 });
  const gold = std('#d8a645', 0.3, { metalness: 0.9 });
  const cable = std('#e9ebec', 0.5);
  const far = cord();

  const group = new THREE.Group();
  const q = Math.PI / 2;

  // Cột lưới: thêm các mốc x trùng mép cổng ở mặt sau để khoét lỗ thật
  const marks = [-14, -9, -6.2, -4.8, 0, 4.8, 6.2, 9, 14].map(
    (x) => 2 * Math.PI - Math.acos(Math.sign(x) * (Math.abs(x) / 50) ** (N / 2)),
  );
  const lo = Math.min(...marks),
    hi = Math.max(...marks);
  const columns = [...turn(144).filter((t) => t < lo - 0.02 || t > hi + 0.02), ...marks].sort(
    (a, b) => a - b,
  );
  const flat = (y: number) => [y, 0, 1, 0];
  const bodyRows = [
    [7, 9, 0, -1],
    ...fillet(8, 1, 1, -q, 0),
    ...[19.8, 29.4, 34.2, 49.5, 64.8, 100, 150].map(flat),
    ...fillet(198, 1, 1, 0, q),
    [199, 9, 0, 1],
  ];
  const body = loft(
    columns,
    bodyRows,
    50,
    N,
    white,
    (x: number, y: number, z: number) =>
      z < 0 && ((Math.abs(x) < 6.2 && y > 34.2 && y < 64.8) || (Math.abs(x) < 4.8 && y > 19.8 && y < 29.4)),
  );
  group.add(body);

  // Chân đế: vành xám loe nhẹ, rãnh tối phía trên
  const round = turn(120);
  group.add(
    loft(
      round,
      [[0.4, 8, 0, -1], ...fillet(1.4, 1.6, 1, -q, 0), ...fillet(4, 1, 0.9, 0, q), [4.9, 7, 0, 1]],
      50.8,
      N,
      rim,
    ),
  );
  group.add(
    loft(
      round,
      [
        [4.6, 3.4, 1, 0.1],
        [7.2, 3.4, 1, 0.1],
      ],
      50,
      N,
      recess,
    ),
  );
  const bottom = new THREE.Mesh(shape(round.slice(0, -1).map((t) => squircle(t, 44, 44, N))), rim);
  bottom.rotation.x = q;
  bottom.position.y = 0.4;
  group.add(bottom);

  // Khe thoát nhiệt dưới nắp: lõi tối và 60 lá mỏng
  group.add(
    loft(
      round,
      [
        [198.6, 9, 1, 0],
        [202.4, 9, 1, 0],
      ],
      50,
      N,
      dark,
    ),
  );
  const blade = new THREE.InstancedMesh(new THREE.BoxGeometry(4, 3.6, 0.95), std('#c9cdd0', 0.6), 60);
  const place = new THREE.Object3D(),
    ring: number[] = [];
  let length = 0;
  const fine = turn(720).map((t) => squircle(t, 45.4, 45.4, N));
  fine.forEach((p, i) => {
    if (i) length += Math.hypot(p[0] - fine[i - 1][0], p[1] - fine[i - 1][1]);
    ring.push(length);
  });
  for (let i = 0, k = 0; i < 60; i++) {
    while (ring[k] < (i / 60) * length) k++;
    const [x, z, nx, nz] = fine[k];
    place.position.set(x, 200.5, z);
    place.rotation.set(0, Math.atan2(-nz, nx) + 0.12, 0);
    place.updateMatrix();
    blade.setMatrixAt(i, place.matrix);
  }
  group.add(blade);

  // Nắp: vành mỏng, mặt trên cong nhẹ
  const dome = Array.from({ length: 15 }, (_, i) => {
    const s = 1 - i / 14;
    return [204.5 + 2.5 * (1 - s ** 2.2), 48.4 - 47.6 * s, 0.11 * s, 1];
  });
  group.add(
    loft(
      round,
      [
        [202, 9, 0, -1],
        ...fillet(202.7, 0.7, 0.7, -q, 0, 4),
        ...fillet(203.8, 0.7, 0.7, 0, q * 0.93, 4),
        ...dome,
      ],
      48.4,
      N,
      white,
    ),
  );

  // Biểu tượng NFC in giữa nắp: chạm điện thoại vào đây để nối WiFi
  const nfc = print(6, 6, 48, (c: CanvasRenderingContext2D) => {
    c.fillStyle = '#8b9096';
    c.beginPath();
    c.roundRect(-2.5, -2.5, 5, 5, 1.1);
    c.fill();
    c.strokeStyle = '#f2f3f3';
    c.lineWidth = 0.66;
    c.lineCap = c.lineJoin = 'round';
    c.beginPath();
    c.moveTo(-1.2, 1.5);
    c.lineTo(-1.2, -1.2);
    c.lineTo(1.2, 1.2);
    c.lineTo(1.2, -1.5);
    c.stroke();
  });
  nfc.rotation.x = -q;
  nfc.position.y = 207.05;
  group.add(nfc);

  // Mặt trước: nút WPS, ba đèn, chữ in
  const front = new THREE.Group();
  front.position.z = 50;
  group.add(front);
  const ringLine = (r: number, y: number, parent: THREE.Object3D) => {
    const g = groove(outlineRound(2 * r, 2 * r, r - 0.001, 16), 0.22, seam);
    g.position.y = y;
    parent.add(g);
  };
  ringLine(5.75, 70, front);
  const labels = print(30, 60, 30, (c: CanvasRenderingContext2D) => {
    const at = (s: string, y: number, size = 1.75) =>
      text(c, s, 0, y - 49, size, { color: '#6d7176', weight: 500 });
    at('WPS', 69.1, 2.5);
    at('SIGNAL', 50.3);
    at('DATA USAGE', 47.7);
    at('MODE', 37.8);
    at('UPDATE', 35.2);
    at('STATUS', 25.8);
  });
  labels.position.set(0, 49, 0.05);
  front.add(labels);
  const lamps = {} as Record<'signal' | 'mode' | 'status', LampSet>,
    nights: ((dark: boolean) => void)[] = [],
    bulbs: THREE.Object3D[] = [];
  for (const [key, y] of [
    ['signal', 54],
    ['mode', 41.5],
    ['status', 29.5],
  ] as const) {
    const l = lamp(0.8, 9);
    l.position.set(0, y, 0.04);
    front.add(l);
    bulbs.push(l);
    lamps[key] = l.userData.set;
    nights.push(l.userData.night);
  }

  // Mặt sau: toạ độ x dương là bên phải khi nhìn từ phía sau
  const back = new THREE.Group();
  back.rotation.y = Math.PI;
  group.add(back);
  const face = new THREE.Group();
  face.position.z = 50;
  back.add(face);
  const pill = groove(outlineRound(23, 99, 11.499, 16), 0.26, seam);
  pill.position.y = 62.5;
  face.add(pill);
  ringLine(5.2, 100, face);
  ringLine(5.2, 83.4, face);
  const mark = print(46, 9, 36, (c: CanvasRenderingContext2D) =>
    wordmark(c, 'Speed Wi‑Fi HOME', 'L13', 0, -1.1, 4.3, '#85898e', '#f2f3f3'),
  );
  mark.position.set(0, 118.5, 0.05);
  face.add(mark);
  const backText = print(22, 74, 30, (c: CanvasRenderingContext2D) => {
    text(c, 'MODE', 0, 99.3 - 70, 1.9, { color: '#8a8e93' });
    text(c, 'UPDATE', 0, 82.7 - 70, 1.7, { color: '#8a8e93' });
    for (const y of [57.2, 41.8]) {
      c.save();
      c.translate(-8, -(y - 70));
      c.rotate(-q);
      text(c, 'LAN', 0, 0, 1.8, { color: '#8a8e93' });
      c.restore();
    }
  });
  backText.position.set(0, 70, 0.05);
  face.add(backText);

  // Hai cổng LAN xếp dọc, xoay 90°
  const well = new THREE.MeshStandardMaterial({ color: '#0b0c0e', roughness: 0.8, side: THREE.BackSide });
  const T = [
    [-5.5, 5.9],
    [-5.5, -5.9],
    [2.6, -5.9],
    [2.6, -3.3],
    [4.3, -3.3],
    [4.3, -1.8],
    [5.5, -1.8],
    [5.5, 1.8],
    [4.3, 1.8],
    [4.3, 3.3],
    [2.6, 3.3],
    [2.6, 5.9],
  ];
  const ledY = new THREE.MeshBasicMaterial({ color: '#c9b23a' }),
    ledG = new THREE.MeshBasicMaterial({ color: '#2e9a68' });
  const lanLeds: THREE.MeshBasicMaterial[][] = [];
  for (const y of [57.15, 41.85]) {
    const port = new THREE.Group();
    port.position.set(0, y, -0.3);
    face.add(port);
    const rect = outlineRound(12.4, 15.3, 0.02, 1);
    port.add(new THREE.Mesh(shape(rect, [T]), plastic));
    port.add(box(11.4, 12, 13, well, 0, 0, -6.6));
    for (let i = 0; i < 8; i++) port.add(box(0.7, 0.42, 9, gold, -4.7, -3.6 + i * 1.03, -5.5));
    const a = box(2.3, 2.1, 0.3, ledY.clone(), 4.6, 5.9, 0.02),
      b = box(2.3, 2.1, 0.3, ledG.clone(), 4.6, -5.9, 0.02);
    port.add(a, b);
    lanLeds.push([a.material, b.material]);
    port.add(box(1.9, 3.7, 0.5, metal, 7.15, 0, 0.45));
  }

  // Lỗ nguồn tròn
  const dc = new THREE.Group();
  dc.position.set(0, 24.6, 0);
  face.add(dc);
  dc.add(
    new THREE.Mesh(
      shape(outlineRound(9.7, 9.7, 0.02, 1), [outlineRound(7.4, 7.4, 3.699, 12).reverse()]),
      white,
    ),
  );
  const lip = new THREE.Mesh(new THREE.TorusGeometry(4, 0.42, 10, 48), white);
  lip.scale.z = 0.7;
  dc.add(lip);
  const bore = cylinder(3.7, 3.7, 10, well, 40, true);
  bore.position.z = -5;
  dc.add(bore);
  const floor = new THREE.Mesh(new THREE.CircleGeometry(3.7, 32), dark);
  floor.position.z = -9.9;
  dc.add(floor);
  const pin = cylinder(0.8, 0.8, 8, metal);
  pin.position.z = -5.4;
  dc.add(pin);

  // Đáy, dựng theo ảnh máy thật: hai gờ cao su ôm hai bên, đĩa giữa có khe thoát nhiệt, tem trắng, nắp RESET che khe SIM
  const under = new THREE.Group();
  under.rotation.x = q;
  under.position.y = 0.36;
  group.add(under);
  const pad = std('#858a91', 0.62);
  for (const side of [1, -1]) {
    const arc = (half: number, n: number, end: number) =>
      Array.from({ length: 61 }, (_, i) => {
        const [x, y] = squircle(-end + (2 * end * i) / 60, half, half, n);
        return new THREE.Vector2(side * x, y);
      });
    const c = new THREE.Shape([...arc(46.4, N, 1.15), ...arc(39.9, 2.5, 0.94).reverse()]);
    under.add(
      new THREE.Mesh(
        new THREE.ExtrudeGeometry(c, {
          depth: 0.16,
          bevelEnabled: true,
          bevelSize: 0.5,
          bevelOffset: -0.5,
          bevelThickness: 0.14,
          bevelSegments: 3,
        }),
        pad,
      ),
    );
  }
  const disc = print(
    82,
    82,
    20,
    (c: CanvasRenderingContext2D) => {
      const edge = (half: number, x: number) => half * (1 - Math.min(Math.abs(x) / half, 1) ** 2.5) ** 0.4;
      const round = (half: number) => {
        c.beginPath();
        turn(160).forEach((t, i) => {
          const [x, y] = squircle(t, half, half, 2.5);
          if (i) c.lineTo(x, y);
          else c.moveTo(x, y);
        });
        c.closePath();
      };
      const pill = (x: number, y: number, w: number, h: number, r: number, fill: string | CanvasGradient) => {
        c.fillStyle = fill;
        c.beginPath();
        c.roundRect(x, -y - h, w, h, r);
        c.fill();
      }; // x, y: góc trái dưới
      round(39.2);
      c.fillStyle = '#aaaeb3';
      c.fill();
      c.lineWidth = 0.4;
      c.strokeStyle = '#6b7076';
      c.stroke();
      for (let i = 0; i < 22; i++) {
        const x = -35.2 + i * 3.352,
          inner = Math.abs(x) < 2.6;
        for (const [from, up] of [
          [20.2, 1],
          [23.4, -1],
        ]) {
          const len = (inner ? 27.4 : edge(37.4, x)) - from;
          if (len < 1.3) continue;
          pill(x - 0.5, up > 0 ? from : -from - len, 1.44, len, 0.72, '#d0d3d6');
          pill(x - 0.72, up > 0 ? from : -from - len, 1.44, len, 0.72, '#141619');
        }
      }
      for (const y of [32.4, -32.6]) {
        c.beginPath();
        c.arc(0, y, 2.7, 0, 7);
        c.fillStyle = '#0e1013';
        c.fill();
        c.beginPath();
        c.arc(0, y, 1.2, 0, 7);
        c.fillStyle = '#4a4f55';
        c.fill();
      }
      c.save();
      round(38.4);
      c.clip();
      pill(-38.4, -21.6, 76.8, 40, 2, '#f1f2f3');
      text(c, 'Model : ZTR02', -34.5, 14.6, 1.75, { color: '#3b3f45', align: 'left' });
      text(c, 'Speed Wi‑Fi HOME 5G L13', -34.5, 11.8, 1.75, { color: '#3b3f45', align: 'left' });
      for (const [x, y, w] of [
        [-34.5, 9.4, 25],
        [-33, -13.6, 27],
        [-33, -16, 21],
        [-31, -18.4, 58],
        [19, -13.6, 14],
        [19, -16, 14],
        [6, -13.6, 11],
      ])
        pill(x, y, w, 0.95, 0.3, '#9ea3a9');
      for (let i = 0, x = -3; x < 33; i++) {
        const w = [0.35, 0.7, 0.35, 1.05, 0.35, 0.7][(i * 5) % 6];
        pill(x, 8.8, w, 4.8, 0, '#22252a');
        x += w + [0.4, 0.7, 0.4][i % 3];
      }
      c.lineWidth = 0.25;
      c.strokeStyle = '#6f747a';
      c.strokeRect(-34, 4.2, 38, 7.6);
      for (let i = 0; i < 3; i++) pill(-32.5, -6.1 - i * 2.3, [32, 34, 24][i], 1, 0.3, '#9ea3a9');
      for (let i = 0; i < 169; i++) {
        const u = i % 13,
          w = (i / 13) | 0,
          eye = (a: number, b: number) => u >= a && u < a + 4 && w >= b && w < b + 4,
          on =
            eye(0, 0) || eye(9, 0) || eye(0, 9)
              ? !((u % 9 === 1 || u % 9 === 2) && (w % 9 === 1 || w % 9 === 2)) || false
              : (u * 7 + w * 5 + ((u * w) % 3)) % 3 !== 1;
        if (on) pill(6.6 + u * 0.76, -2.4 - w * 0.76, 0.76, 0.76, 0, '#22252a');
      }
      for (const [x, y, w, h] of [
        [19, 0.4, 15, 1.6],
        [19, -2.4, 15, 1.6],
        [19, -8, 5.6, 4],
        [26, -8, 8, 4],
      ]) {
        c.strokeRect(x, -y - h, w, h);
      }
      c.restore();
      pill(-31.4, -1.2, 46.4, 8.2, 4.1, '#7d8288');
      pill(-31, -1.2, 45.6, 7.6, 3.8, '#92979d');
      const g = c.createLinearGradient(0, -6.2, 0, 0.4);
      g.addColorStop(0, '#b9bdc1');
      g.addColorStop(1, '#a1a6ab');
      pill(-28.4, -0.5, 42.6, 6.7, 1.8, '#6f747a');
      pill(-28.2, -0.2, 42.2, 6.3, 1.7, g);
      text(c, 'RESET /', -8.8, 1.75, 3.1, { color: '#7a7f85', weight: 500 });
      c.fillStyle = '#7a7f85';
      c.beginPath();
      c.moveTo(-1.6, -1.6);
      c.lineTo(-1.6, -4.4);
      c.lineTo(0.1, -4.4);
      c.lineTo(0.9, -3.6);
      c.lineTo(0.9, -1.6);
      c.fill();
      pill(-0.9, 2.1, 1.1, 0.9, 0.1, '#b0b4b8');
    },
    { roughness: 0.55 },
  );
  disc.position.z = 0.08;
  under.add(disc);

  // Dây nguồn
  const plug = new THREE.Group();
  back.add(plug);
  const head = new THREE.Group();
  head.position.set(0, 24.6, 50);
  plug.add(head);
  const barrel = cylinder(2.7, 2.7, 9.5, metal);
  barrel.position.z = -3.6;
  head.add(barrel);
  const collar = cylinder(3.4, 3.4, 1.6, plastic);
  collar.position.z = 1.4;
  head.add(collar);
  const cap = new THREE.Mesh(new THREE.CapsuleGeometry(4.5, 9, 8, 24), cable);
  cap.position.set(0, -2.2, 6.6);
  head.add(cap);
  const relief = new THREE.Mesh(new THREE.CylinderGeometry(3.1, 2.3, 7, 20), cable);
  relief.position.set(0, -13, 6.6);
  head.add(relief);
  plug.add(
    tube(
      [
        [0, 9.5, 56.6],
        [0.6, 5, 57.4],
        [5, 2.6, 62],
        [22, 2, 76],
        [70, 1.9, 96],
        [190, 1.9, 98],
        [420, 1.9, 60],
        [900, 1.9, -60],
      ],
      1.9,
      far,
      120,
    ),
  );

  // Dây LAN (hãng tặng kèm một sợi)
  const lan = new THREE.Group();
  back.add(lan);
  const clear = new THREE.MeshPhysicalMaterial({
    color: '#eef3f6',
    roughness: 0.18,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1,
  });
  lan.add(box(7.6, 11.4, 19, clear, -1.2, 57.15, 53));
  for (let i = 0; i < 8; i++) lan.add(box(0.5, 0.5, 8, gold, -4.6, 57.15 - 3.6 + i * 1.03, 48));
  const boot = new THREE.Mesh(new THREE.CapsuleGeometry(4.3, 9, 6, 20), cable);
  boot.rotation.x = q;
  boot.position.set(-1.2, 57.15, 66);
  boot.scale.x = 0.82;
  lan.add(boot);
  lan.add(
    tube(
      [
        [-1.2, 57.15, 70],
        [-1.4, 56, 84],
        [-5, 38, 98],
        [-16, 12, 108],
        [-34, 2.7, 116],
        [-90, 2.7, 120],
        [-230, 2.7, 96],
        [-460, 2.7, 20],
        [-900, 2.7, -120],
      ],
      2.7,
      far,
      140,
    ),
  );

  bake(plug);
  bake(lan);
  bake(group, [plug, lan, ...bulbs]);
  return {
    group,
    lamps,
    plug,
    lan,
    lanLeds,
    night: (dark: boolean) => nights.forEach((f) => f(dark)),
    foot: { hx: 0.5, hz: 0.5, r: 0.34 },
  };
}
