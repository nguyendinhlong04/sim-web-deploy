// Speed Wi-Fi DOCK 5G 01 — máy 140 × 72 × 15,4 mm, đế 160 × 54 × 52 mm. Gốc ở giữa đáy đế.
import * as THREE from 'three';
import shell from './dock-shell.json';
import {
  bake,
  box,
  cord,
  groove,
  lamp,
  outlineRound,
  print,
  shape,
  slab,
  text,
  tube,
  type LampSet,
  wordmark,
} from './kit';
import { makeScreen } from './screen';

const LEAN = (-12 * Math.PI) / 180; // máy ngả ra sau khi nằm trong đế
const SEAT = { y: 23.8, z: 6.2 };

function shellMesh(material: THREE.Material) {
  const raw = Uint8Array.from(atob(shell.data), (c) => c.charCodeAt(0)).buffer;
  const [vertices, count] = new Uint32Array(raw, 0, 2);
  const p = new Int16Array(raw, 8, vertices * 3),
    n = new Int16Array(raw, 8 + vertices * 6, vertices * 3);
  const g = new THREE.BufferGeometry();
  g.setAttribute(
    'position',
    new THREE.BufferAttribute(
      Float32Array.from(p, (v) => v / 200),
      3,
    ),
  );
  g.setAttribute(
    'normal',
    new THREE.BufferAttribute(
      Float32Array.from(n, (v) => v / 32767),
      3,
    ),
  );
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(raw, 8 + vertices * 12, count), 1));
  return new THREE.Mesh(g, material);
}

export function makeDock() {
  const std = (color: string, roughness: number, extra?: THREE.MeshStandardMaterialParameters) =>
    new THREE.MeshStandardMaterial({ color, roughness, ...extra });
  const matte = new THREE.MeshPhysicalMaterial({
    color: '#171b22',
    roughness: 0.46,
    clearcoat: 0.12,
    clearcoatRoughness: 0.5,
  });
  const cradleMat = new THREE.MeshPhysicalMaterial({
    color: '#191d25',
    roughness: 0.52,
    clearcoat: 0.08,
    clearcoatRoughness: 0.6,
  });
  const seam = std('#0d0f12', 0.6);
  const black = std('#060709', 0.55);
  const metal = std('#c4c8ce', 0.24, { metalness: 0.95 });
  const gold = std('#d8a645', 0.3, { metalness: 0.9 });
  const cable = std('#e9ebec', 0.5);
  const far = cord();
  const q = Math.PI / 2;
  const group = new THREE.Group();

  // ---- Đế
  const cradle = new THREE.Group();
  group.add(cradle);
  cradle.add(shellMesh(cradleMat));
  const face = new THREE.Group();
  face.position.set(0, 13, 22.96);
  face.rotation.x = LEAN * 1.105;
  cradle.add(face);
  const label = print(150, 16, 20, (c: CanvasRenderingContext2D) => {
    wordmark(c, 'Speed Wi‑Fi DOCK', '', 0, -1.6, 5, '#a9adb3', '#26292e');
    text(c, 'LAN', 50, -4.6, 2, { color: '#a9adb3' });
    text(c, 'POWER', 60.5, -4.6, 2, { color: '#a9adb3' });
  });
  label.position.z = 0.06;
  face.add(label);
  const lamps = {} as Record<'lan' | 'power', LampSet>;
  const bulbs: THREE.Object3D[] = [];
  for (const [key, x] of [
    ['lan', 50],
    ['power', 60.5],
  ] as const) {
    const l = lamp(0.95, 15, '#0c0e10', true);
    l.position.set(x, 1, 0.06);
    face.add(l);
    bulbs.push(l);
    lamps[key] = l.userData.set;
  }
  // đầu USB-C dựng trong lòng đế
  const male = new THREE.Group();
  male.position.set(43, SEAT.y - 0.4, SEAT.z);
  male.rotation.x = LEAN;
  cradle.add(male);
  const maleBody = new THREE.Mesh(
    new THREE.ExtrudeGeometry(
      new THREE.Shape(outlineRound(8.3, 2.5, 1.2, 6).map(([x, y]) => new THREE.Vector2(x, y))),
      { depth: 6.4, bevelEnabled: false },
    ),
    metal,
  );
  maleBody.rotation.x = -q;
  male.add(maleBody);
  // cổng LAN và USB-C sau đế
  const rear = new THREE.Group();
  rear.rotation.y = Math.PI;
  cradle.add(rear);
  const jack = new THREE.Group();
  jack.position.set(0, 19.6, 21.6);
  rear.add(jack);
  const T = [
    [-6.1, 4.4],
    [-6.1, -3.4],
    [-3.4, -3.4],
    [-3.4, -5],
    [-1.9, -5],
    [-1.9, -6.2],
    [1.9, -6.2],
    [1.9, -5],
    [3.4, -5],
    [3.4, -3.4],
    [6.1, -3.4],
    [6.1, 4.4],
  ].reverse();
  jack.add(new THREE.Mesh(shape(outlineRound(16.2, 15, 0.4, 2), [T]), metal));
  const well = new THREE.MeshStandardMaterial({ color: '#0b0c0e', roughness: 0.8, side: THREE.BackSide });
  jack.add(box(12.6, 11.4, 11, well, 0, -0.9, -5.6));
  for (let i = 0; i < 8; i++) jack.add(box(0.42, 0.7, 8, gold, -3.6 + i * 1.03, 3.6, -4.6));
  const usb = new THREE.Group();
  usb.position.set(-42, 13.3, 20.4);
  rear.add(usb);
  usb.add(
    new THREE.Mesh(shape(outlineRound(13.4, 6.8, 3.3, 10), [outlineRound(9, 3.2, 1.58, 8).reverse()]), black),
  );
  usb.add(
    new THREE.Mesh(
      shape(outlineRound(9.4, 3.6, 1.75, 8), [outlineRound(8.7, 2.9, 1.42, 8).reverse()]),
      metal,
    ),
  );
  usb.add(box(6.6, 0.7, 4, std('#1b1d20', 0.6), 0, 0, -1.6));
  usb.add(box(9.2, 3.4, 6, well, 0, 0, -3.1));

  // ---- Máy cầm tay (gốc ở giữa thân)
  const unit = new THREE.Group(); // không nằm trong group: máy rời đế đi được
  unit.add(slab(140, 72, 15.4, 13.2, 6.4, 0.9, matte));
  const glass = new THREE.Mesh(
    shape(outlineRound(78, 53, 4.6, 12)),
    new THREE.MeshPhysicalMaterial({
      color: '#030405',
      roughness: 0.14,
      specularIntensity: 0.22,
      clearcoat: 0.1,
      clearcoatRoughness: 0.04,
    }),
  );
  glass.position.z = 7.74;
  unit.add(glass);
  const seamGlass = groove(outlineRound(78.4, 53.4, 4.8, 12), 0.16, seam);
  seamGlass.position.z = 7.73;
  unit.add(seamGlass);
  const screen = makeScreen();
  screen.mesh.position.z = 7.78;
  unit.add(screen.mesh);
  // nút nguồn cạnh trên, khay SIM và USB-C cạnh dưới
  const power = new THREE.Mesh(new THREE.CapsuleGeometry(1.35, 9, 6, 16), matte);
  power.rotation.z = q;
  power.scale.set(0.62, 1, 1);
  power.position.set(45, 36.05, 0);
  unit.add(power);
  const lower = new THREE.Group();
  lower.rotation.x = q;
  lower.position.y = -36;
  unit.add(lower); // y cục bộ = +z của máy
  const hole = new THREE.Mesh(shape(outlineRound(9.4, 3.4, 1.65, 8)), black);
  hole.position.set(43, 0, 0.05);
  lower.add(hole);
  const rimC = new THREE.Mesh(
    shape(outlineRound(9.6, 3.6, 1.75, 8), [outlineRound(8.8, 2.8, 1.38, 8).reverse()]),
    metal,
  );
  rimC.position.set(43, 0, 0.07);
  lower.add(rimC);
  lower.add(box(6.4, 0.7, 0.2, std('#23262a', 0.5), 43, 0, 0.06));
  // Khay SIM bên trái (lỗ chọc ở đầu phải của khay), lỗ RESET ngoài cùng bên phải cổng USB-C — theo hình vẽ của hãng.
  const tray = groove(outlineRound(17.6, 3.6, 1.75, 8), 0.18, seam);
  tray.position.set(-40, 0, 0.05);
  lower.add(tray);
  const eject = new THREE.Mesh(new THREE.CircleGeometry(0.55, 16), black);
  eject.position.set(-33.4, 0, 0.07);
  lower.add(eject);
  const reset = new THREE.Mesh(new THREE.CircleGeometry(0.5, 16), black);
  reset.position.set(56, 0, 0.07);
  lower.add(reset);
  const engraved = print(56, 16, 22, (c: CanvasRenderingContext2D) =>
    wordmark(c, 'Speed Wi‑Fi DOCK', '01', 0, -1.6, 4.6, '#53585f', '#24272c'),
  );
  engraved.rotation.y = Math.PI;
  engraved.position.set(-28, -20, -7.76);
  unit.add(engraved);

  // Tư thế nằm trong đế: điểm giữa thân máy (mm) khi nhấc lên một đoạn lift
  const up = new THREE.Vector3(0, Math.cos(LEAN), Math.sin(LEAN));
  const seat = (lift: number, out: THREE.Vector3) =>
    out.set(0, SEAT.y, SEAT.z).addScaledVector(up, 36 + lift);

  // Dây nguồn USB-C và dây LAN cắm sau đế
  const usbCable = new THREE.Group();
  usbCable.name = 'usbCable';
  rear.add(usbCable);
  const plugShell = new THREE.Mesh(new THREE.CapsuleGeometry(3.1, 12, 6, 18), cable);
  plugShell.rotation.x = q;
  plugShell.scale.x = 1.75;
  plugShell.position.set(-42, 13.3, 32);
  usbCable.add(plugShell);
  usbCable.add(
    tube(
      [
        [-42, 13.3, 39],
        [-42, 12, 52],
        [-46, 4, 70],
        [-58, 1.9, 88],
        [-110, 1.9, 100],
        [-260, 1.9, 70],
        [-560, 1.9, -30],
        [-1000, 1.9, -200],
      ],
      1.9,
      far,
      130,
    ),
  );
  const lan = new THREE.Group();
  rear.add(lan);
  const clear = new THREE.MeshPhysicalMaterial({
    color: '#eef3f6',
    roughness: 0.18,
    transparent: true,
    opacity: 0.62,
    clearcoat: 1,
  });
  lan.add(box(11.4, 7.6, 18, clear, 0, 20.4, 24));
  const boot = new THREE.Mesh(new THREE.CapsuleGeometry(4.3, 9, 6, 20), cable);
  boot.rotation.x = q;
  boot.position.set(0, 20.2, 38);
  boot.scale.z = 0.86;
  lan.add(boot);
  lan.add(
    tube(
      [
        [0, 20.2, 43],
        [0, 19, 58],
        [4, 8, 76],
        [14, 2.7, 92],
        [70, 2.7, 112],
        [230, 2.7, 90],
        [520, 2.7, -10],
        [1000, 2.7, -220],
      ],
      2.7,
      far,
      130,
    ),
  );

  bake(usbCable);
  bake(lan);
  bake(cradle, [usbCable, lan, ...bulbs]);
  bake(unit, [screen.mesh]);
  return {
    group,
    unit,
    seat,
    lean: LEAN,
    screen,
    lamps,
    usbCable,
    lan,
    foot: { hx: 0.79, hz: 0.25, r: 0.06 },
    footUnit: { hx: 0.7, hz: 0.077, r: 0.05 },
  };
}
