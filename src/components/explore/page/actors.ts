// Hai "diễn viên" của trang Khám phá: L13 và DOCK. Mỗi máy tự dựng khối, đồ vật quanh nó và làm theo khung hình của kịch bản.
import * as THREE from 'three';

import type { ExploreCopy } from '../copy/types';
import { FILMS, PIC, type Part, type Pose, type SceneId } from '../script';
import { makeDock } from './scene/dock';
import { halo } from './scene/kit';
import { makeL13 } from './scene/l13';
import { makeCrowd, makePhone, makeRoom, makeRuler, makeSignal, type PhoneType } from './scene/props';
import type { createStage } from './scene/stage';

type Stage = ReturnType<typeof createStage>;

export type Moment = {
  scene: SceneId;
  /** Giờ trong ngày 0..24. */
  hour: number;
  /** Đồng hồ của trang (giây) cho sóng, đèn nháy. */
  clock: number;
  still: boolean;
  /** Khách đang xoay máy bao nhiêu độ. */
  turn: number;
  /** Viền sáng đang ở bộ phận nào, sáng bao nhiêu (`follow.ts`). */
  ring: { part: number; mark: number };
  /** Hôm nay (0 giờ UTC của ngày Tokyo) — màn hình DOCK hiện đúng ngày khách đang xem. */
  today: number;
};

/** Nhãn cạnh đèn / màn hình máy. `face`: chỗ đó đang quay về phía khách bao nhiêu (1 = nhìn thẳng, ≤ 0 = đã khuất sau máy). */
export type Tag = { text: string; color: string; at: THREE.Vector3; place: 'side' | 'above'; face: number };

export type Actor = {
  update: (p: Pose, m: Moment) => void;
  tag: (p: Pose, scene: SceneId) => Tag;
  /** Tâm vòng thời gian trên mặt bàn. */
  dialX: (p: Pose) => number;
  parts: Partial<Record<'l13' | 'dock' | 'unit', THREE.Object3D>>;
  /** Khung hình này còn tự chuyển động (sóng, đèn nháy) dù khách không cuộn. */
  lively: (p: Pose) => boolean;
  /** Thước đo của L13. */
  marks?: Record<'tall' | 'wide' | 'deep', THREE.Vector3>;
  /** Hình chưa nằm trên máy nào lúc dựng trang (hình điện thoại của các cảnh sau) — nạp sẵn lên GPU. */
  maps: readonly THREE.Texture[];
};

const D = Math.PI / 180;
export const GREEN = '#35d07f';
export const ORANGE = '#ff9a2e';

/** Màn hẹp: chỗ đứng ngoài khung gần hơn, để máy đi ra đi vào nhanh như trên màn rộng. */
const reachOf = (stage: Stage) => {
  const near = stage.camera.aspect < 1.3 ? 0.4 : 1;
  return (x: number) => (Math.abs(x) <= 1 ? x : Math.sign(x) * (1 + (Math.abs(x) - 1) * near));
};

function placePhone(phone: THREE.Group, p: Pose) {
  phone.visible = p.phone > 0.01;
  phone.position.set(p.px + Math.sign(p.px) * (1 - p.phone) * 2.6, 0.76, p.pz);
  phone.rotation.set(-0.05, p.pyaw * D, 0.03 * -Math.sign(p.pyaw));
  phone.userData.set(p.pic, p.show);
}

const FACE: Record<'front' | 'back' | 'top' | 'bottom', [number, number, number]> = {
  front: [0, 0, 0],
  back: [0, Math.PI, 0],
  top: [-Math.PI / 2, 0, 0],
  bottom: [Math.PI / 2, 0, 0],
};
/** Viền sáng của từng bộ phận, gắn thẳng lên thân máy: máy quay hay máy xoay kiểu gì cũng ôm đúng chỗ. */
function ringsOf(parts: readonly Part[], body: Record<string, THREE.Object3D>) {
  const rings = parts.map(({ ring }) => {
    if (!ring) return null;
    const group = halo(...ring.size);
    group.rotation.set(...FACE[ring.face]);
    group.position.set(...ring.at).add(new THREE.Vector3(0, 0, 0.35).applyEuler(group.rotation));
    body[ring.on].add(group);
    return group;
  });
  return ({ ring }: Moment) => rings.forEach((r, i) => r?.userData.set(i === ring.part ? ring.mark : 0));
}

export function playL13(
  stage: Stage,
  copy: ExploreCopy,
  type: PhoneType,
  logo: CanvasImageSource | null,
): Actor {
  const WINDOW = { x: -0.22, z: -1.34 };
  const l13 = makeL13();
  const crowd = makeCrowd([
    { r: 1.62, n: 6, from: -124, to: 124 },
    { r: 2.3, n: 8, from: -124, to: 124 },
    { r: 3, n: 8, from: -108, to: 108 },
    { r: 3.7, n: 10, from: -104, to: 104 },
  ]);
  const ruler = makeRuler();
  const phone = makePhone(logo, copy.phone, type, [PIC.call, PIC.chatL13]);
  const room = makeRoom();
  const signal = makeSignal();
  for (const g of [l13.group, phone]) g.scale.setScalar(0.01);
  stage.world.add(room, l13.group, crowd, ruler, phone, signal);
  room.position.set(WINDOW.x, 0, WINDOW.z);
  const side = reachOf(stage);
  const at = new THREE.Vector3();
  const t = copy.tags;
  const ring = ringsOf(FILMS.l13.parts, { l13: l13.group });

  return {
    parts: { l13: l13.group },
    marks: ruler.userData.marks,
    maps: phone.userData.maps,
    dialX: (p) => side(p.lx),
    lively: (p) => p.signal > 0.02 || p.wave > 0.02 || (p.lamp > 0.05 && p.ok < 0.5) || p.llan < 4,
    update(p, m) {
      const x = side(p.lx);
      const yaw = (p.lyaw + m.turn) * D;
      l13.group.position.set(x, p.ly, p.lz);
      l13.group.rotation.set(p.ltilt * D, yaw, 0);
      l13.plug.visible = p.plug < 460;
      l13.plug.position.z = p.plug;
      l13.lan.visible = p.llan < 460;
      l13.lan.position.z = p.llan;
      ring(m);

      // STATUS: cam nhấp nháy lúc đang nối mạng, xanh khi đã vào mạng. SIGNAL: cam lúc đang dò, xanh khi sóng tốt.
      const good = p.ok > 0.5;
      const pulse = m.still || good ? 1 : 0.55 + 0.45 * Math.sin(m.clock * 7);
      l13.lamps.status(good ? GREEN : ORANGE, p.lamp * pulse);
      l13.lamps.signal(
        p.sig > 0.5 ? GREEN : ORANGE,
        good ? p.lamp * Math.min(Math.abs(p.sig - 0.5) * 3, 1) : 0,
      );
      l13.lamps.mode(GREEN, good ? p.lamp : 0);
      l13.night(stage.state.dark > 0.5);
      const linked = p.llan < 4;
      l13.lanLeds[0][1].color.set(linked ? '#3dff9a' : '#2e9a68');
      l13.lanLeds[0][0].color.set(linked && (m.still || Math.sin(m.clock * 11) > 0) ? '#ffe14a' : '#a8952f');

      crowd.visible = p.crowd > 0.02;
      if (crowd.visible) crowd.userData.set(p.reach, stage.state.dark > 0.5, p.crowd);
      stage.uniforms.wave.value.set(x, 0, m.still ? 0.35 : m.clock * 0.16, p.wave * 0.85);

      const time = m.still ? 0.5 : m.clock * 0.22;
      if (p.inlet > 0.5) {
        // Sóng vào qua cửa sổ, tới nơi thì vừa đúng dáng máy.
        signal.position.set(x, 1.04, p.lz);
        signal.rotation.set(-Math.PI / 2, 0, 0);
        signal.userData.set(time, p.signal, 0.56, 1.12, 2.2, WINDOW.x - x, 0.9);
      } else {
        signal.position.set(x, 0, p.lz);
        signal.quaternion.identity();
        signal.userData.set(time, p.signal, 2.12, 1, 1);
      }
      room.visible = p.room > 0.004;
      if (room.visible) room.userData.set(p.room);
      ruler.visible = p.ruler > 0.02;
      ruler.userData.material.opacity = p.ruler;
      placePhone(phone, p);

      const lie = Math.min(Math.max(-p.ltilt / 60, 0), 1);
      const mix = (a: number, b: number) => a + (b - a) * lie;
      const { hx, hz, r } = l13.foot;
      stage.shadow(
        0,
        x,
        mix(p.lz, -0.75),
        lie > 0.5 ? 0 : yaw,
        { hx, hz: mix(hz, 0.9), r: mix(r, 0.2) },
        mix(1, 0.55),
        1 + lie,
      );
      stage.shadow(
        1,
        phone.position.x,
        p.pz,
        p.pyaw * D,
        { hx: 0.34, hz: 0.05, r: 0.04 },
        0.7 * p.phone,
        1.6,
      );
      stage.shadow(2, 0, 0, 0, l13.foot, 0);
    },
    tag(p, scene) {
      // Đèn STATUS (vào mạng) hay đèn SIGNAL (sóng) tuỳ cảnh đang nói tới đèn nào.
      const status = scene !== 'l13-signal';
      const good = status ? p.ok > 0.5 : p.sig > 0.5;
      at.set(1.6, status ? 29.5 : 54, 50.4);
      l13.group.localToWorld(at);
      return {
        text: status ? (good ? t.connected : t.connecting) : good ? t.signalGood : t.signalSearch,
        color: good ? GREEN : ORANGE,
        at,
        place: 'side',
        face: Math.cos(l13.group.rotation.y),
      };
    },
  };
}

export function playDock(
  stage: Stage,
  copy: ExploreCopy,
  type: PhoneType,
  logo: CanvasImageSource | null,
): Actor {
  const dock = makeDock();
  const unit = new THREE.Group();
  unit.add(dock.unit);
  const team = makeCrowd([
    { r: 1.4, n: 8, from: -150, to: 150 },
    { r: 2.05, n: 12, from: -142, to: 142 },
    { r: 2.7, n: 12, from: -125, to: 125 },
    { r: 3.4, n: 16, from: -118, to: 118 },
  ]);
  const phone = makePhone(logo, copy.phone, type, [PIC.scan, PIC.chatDock]);
  const signal = makeSignal();
  for (const g of [dock.group, unit, phone]) g.scale.setScalar(0.01);
  stage.world.add(dock.group, unit, team, phone, signal);
  const side = reachOf(stage);
  const lean = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), dock.lean);
  const up = new THREE.Vector3(0, 1, 0);
  const seatPos = new THREE.Vector3();
  const seatQ = new THREE.Quaternion();
  const freePos = new THREE.Vector3();
  const freeQ = new THREE.Quaternion();
  const e = new THREE.Euler();
  const at = new THREE.Vector3();
  const face = new THREE.Vector3();
  const ring = ringsOf(FILMS.dock.parts, { unit });

  return {
    parts: { dock: dock.group, unit },
    maps: phone.userData.maps,
    dialX: (p) => side(p.dx) * (p.free > 0.5 ? 0 : 1),
    lively: (p) => p.signal > 0.02 || p.wave > 0.02,
    update(p, m) {
      const x = side(p.dx);
      const yaw = (p.dyaw + m.turn) * D;
      const here = Math.abs(p.dx) < 4.4 && p.dz > -5;
      dock.group.visible = here;
      dock.group.position.set(x, 0, p.dz);
      dock.group.rotation.y = yaw;
      dock.lan.visible = p.dlan < 460;
      dock.lan.position.z = p.dlan;

      // Máy: nằm trong đế (nhấc lên theo rãnh) ↔ cầm trên tay.
      dock.seat(p.lift, seatPos).multiplyScalar(0.01).applyAxisAngle(up, yaw);
      seatPos.x += x;
      seatPos.z += p.dz;
      seatQ.setFromAxisAngle(up, yaw).multiply(lean);
      freePos.set(p.ux, p.uy, p.uz);
      freeQ.setFromEuler(e.set(p.urx * D, (p.ury + m.turn) * D, p.urz * D, 'YXZ'));
      unit.position.lerpVectors(seatPos, freePos, p.free);
      unit.quaternion.slerpQuaternions(seatQ, freeQ, p.free);
      ring(m);
      const seated = p.free < 0.04 && p.lift < 3;
      dock.lamps.power(GREEN, seated ? 0.95 : 0);
      dock.lamps.lan(GREEN, seated && p.dlan < 4 ? 0.95 : 0);

      team.visible = p.crowd > 0.02;
      const users: number = team.visible
        ? team.userData.set(p.reach, stage.state.dark > 0.5, p.crowd)
        : p.free > 0.5
          ? 1
          : 3;
      stage.uniforms.wave.value.set(p.ux, p.uz, m.still ? 0.35 : m.clock * 0.16, p.wave * 0.85);
      signal.position.set(p.ux, p.uy, p.uz);
      signal.userData.set(m.still ? 0.5 : m.clock * 0.22, p.signal, 0.42, 1.52, 0.4);
      placePhone(phone, p);

      // Màn hình chạy theo đồng hồ của bầu trời, ngày là ngày khách đang xem. Máy chỉ hiện 5G khi máy thật cũng dùng 5G: đủ sóng, pin
      // trên một nửa hoặc đang nằm trên đế.
      const date = new Date(m.today + Math.floor(p.hour / 24) * 864e5);
      const bars = Math.round(p.bars);
      dock.screen.set({
        on: Math.min(p.screen, 1),
        qr: Math.round(Math.min(Math.max(p.screen - 1, 0), 1) * 20) / 20,
        docked: seated,
        month: date.getUTCMonth() + 1,
        day: date.getUTCDate(),
        weekday: date.getUTCDay(),
        minute: (Math.round(m.hour * 12) * 5) % 1440,
        bars,
        battery: Math.round(p.bat * 100),
        charging: seated && p.bat < 0.995,
        fast: bars > 2 && (p.bat > 0.5 || seated),
        users,
      });

      stage.shadow(
        0,
        phone.position.x,
        p.pz,
        p.pyaw * D,
        { hx: 0.34, hz: 0.05, r: 0.04 },
        0.7 * p.phone,
        1.6,
      );
      stage.shadow(1, x, p.dz, yaw, dock.foot, here ? 1 : 0);
      const flat = Math.abs(Math.sin(p.urx * D)) * p.free;
      const high = Math.max(unit.position.y - 0.36 * (1 - flat) - 0.08, 0);
      stage.shadow(
        2,
        unit.position.x,
        unit.position.z,
        p.free > 0.5 ? (p.ury + m.turn) * D : yaw,
        { hx: 0.68, hz: 0.077 + 0.27 * flat, r: 0.07 },
        p.free * 0.7 * Math.exp(-high * 1.1),
        1 + high * 2.6,
      );
    },
    tag(p) {
      const good = Math.round(p.bars) > 3;
      at.set(-19, 15.6, 7.9);
      unit.localToWorld(at);
      return {
        text: good ? copy.tags.dockGood : copy.tags.dockSearch,
        color: good ? GREEN : ORANGE,
        at,
        place: 'above',
        face: face.set(0, 0, 1).applyQuaternion(unit.quaternion).z,
      };
    },
  };
}
