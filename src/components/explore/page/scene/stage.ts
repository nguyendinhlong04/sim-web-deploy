// Sân khấu: bầu trời theo giờ, mặt bàn phản chiếu, ánh sáng phòng chụp và máy quay.
import * as THREE from 'three';

import { MELT, SPILL } from '../edge';

// Bầu trời trong ngày. low = sát chân trời, ground = mặt bàn (cũng là màu nền phần chữ).
type SkyStop = Record<'top' | 'mid' | 'low' | 'cloud' | 'key', string> &
  Record<'h' | 'keyI' | 'env' | 'sun', number>;
const SKY_STOPS: SkyStop[] = [
  {
    h: 5,
    top: '#33598f',
    mid: '#8aa9cf',
    low: '#f7d3bd',
    cloud: '#ffe7d8',
    key: '#ffd2ad',
    keyI: 1.5,
    env: 0.72,
    sun: 0.35,
  },
  {
    h: 7,
    top: '#3b86da',
    mid: '#84bdf1',
    low: '#fbe0c4',
    cloud: '#fff4e8',
    key: '#ffe6c8',
    keyI: 2.1,
    env: 0.92,
    sun: 0.3,
  },
  {
    h: 7.4,
    top: '#3084de',
    mid: '#78b7f3',
    low: '#ece7ec',
    cloud: '#fffaf3',
    key: '#fff0db',
    keyI: 2.25,
    env: 0.96,
    sun: 0.16,
  },
  {
    h: 7.9,
    top: '#2380e2',
    mid: '#5fadf4',
    low: '#b4dbfb',
    cloud: '#ffffff',
    key: '#fff6e8',
    keyI: 2.4,
    env: 1,
    sun: 0,
  },
  {
    h: 13,
    top: '#1c79de',
    mid: '#54a7f3',
    low: '#a9d6fb',
    cloud: '#ffffff',
    key: '#ffffff',
    keyI: 2.5,
    env: 1.02,
    sun: 0,
  },
  {
    h: 15.2,
    top: '#1f7bdd',
    mid: '#58a9f2',
    low: '#aed8fb',
    cloud: '#ffffff',
    key: '#fff8ee',
    keyI: 2.4,
    env: 1,
    sun: 0,
  },
  {
    h: 15.9,
    top: '#2d80d8',
    mid: '#79b6ee',
    low: '#ebe6ea',
    cloud: '#fff9f1',
    key: '#ffefd8',
    keyI: 2.3,
    env: 0.96,
    sun: 0.12,
  },
  {
    h: 16.5,
    top: '#3c85d2',
    mid: '#93c0e8',
    low: '#ffe3bd',
    cloud: '#fff3e2',
    key: '#ffe2b8',
    keyI: 2.2,
    env: 0.92,
    sun: 0.25,
  },
  {
    h: 18,
    top: '#2a4f8e',
    mid: '#7f9ac6',
    low: '#ffc6a3',
    cloud: '#ffd9bf',
    key: '#ffc39a',
    keyI: 1.7,
    env: 0.62,
    sun: 0.4,
  },
  {
    h: 19.2,
    top: '#0e1b42',
    mid: '#243f77',
    low: '#6d7fae',
    cloud: '#5a6da0',
    key: '#fff7ef',
    keyI: 2.1,
    env: 0.3,
    sun: 0.05,
  },
  {
    h: 21,
    top: '#060c20',
    mid: '#0e2048',
    low: '#234377',
    cloud: '#2b4a80',
    key: '#fff8f1',
    keyI: 2.6,
    env: 0.2,
    sun: 0,
  },
  {
    h: 24,
    top: '#050a1b',
    mid: '#0b1a3c',
    low: '#1b3665',
    cloud: '#223e70',
    key: '#fff8f1',
    keyI: 2.5,
    env: 0.18,
    sun: 0,
  },
];
const DAY = new THREE.Color().setStyle('#ffffff', THREE.LinearSRGBColorSpace);
const NIGHT = new THREE.Color().setStyle('#0a1230', THREE.LinearSRGBColorSpace);
const raw = (hex: string) => new THREE.Color().setStyle(hex, THREE.LinearSRGBColorSpace); // giữ nguyên số sRGB, trộn thẳng
const TINTS = ['top', 'mid', 'low', 'cloud'] as const;
const SKY = SKY_STOPS.map((s) => ({
  ...s,
  top: raw(s.top),
  mid: raw(s.mid),
  low: raw(s.low),
  cloud: raw(s.cloud),
  key: new THREE.Color(s.key),
}));

type Look = Record<(typeof TINTS)[number] | 'key', THREE.Color> & Record<'keyI' | 'env' | 'sun', number>;
const blankLook = (): Look => ({
  top: raw('#000'),
  mid: raw('#000'),
  low: raw('#000'),
  cloud: raw('#000'),
  key: new THREE.Color(),
  keyI: 0,
  env: 0,
  sun: 0,
});
function mixLook(out: Look, a: Look, b: Look, t: number) {
  for (const k of [...TINTS, 'key'] as const) out[k].copy(a[k]).lerp(b[k], t);
  for (const k of ['keyI', 'env', 'sun'] as const) out[k] = a[k] + (b[k] - a[k]) * t;
  return out;
}
/** Bầu trời lúc `h` giờ. */
function lookAt(h: number, out: Look) {
  // từ nửa đêm tới gần sáng: trời đêm chuyển dần sang hửng đông
  if (h < SKY[0].h) return mixLook(out, SKY[SKY.length - 1], SKY[0], THREE.MathUtils.smoothstep(h, 2.5, 5));
  let i = 0;
  while (i < SKY.length - 2 && h > SKY[i + 1].h) i++;
  const [a, b] = [SKY[i], SKY[i + 1]];
  return mixLook(out, a, b, Math.min(Math.max((h - a.h) / (b.h - a.h), 0), 1));
}
/** Đêm trôi nhanh (3 ngày dùng thử): trời chỉ ngả vàng rồi sáng lại giữa hai mốc này, trang không chớp tối. */
const CALM = { from: 17, to: 6.8 };

const NOISE = `
float hash(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
float fbm(vec2 p){ float v=0.,a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p=p*2.03+vec2(17.1,9.2); a*=.5; } return v; }`;

function studio(renderer: THREE.WebGLRenderer) {
  const room = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(20, 32, 24),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader:
        'varying vec3 p; void main(){ p=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
      fragmentShader:
        'varying vec3 p; void main(){ float u=smoothstep(-.25,.9,p.y); vec3 c=mix(vec3(.62,.66,.72),vec3(.7,.86,1.12),u); c*=mix(.62,1.,smoothstep(-1.,.1,p.y)); gl_FragColor=vec4(c*.8,1.); }',
    }),
  );
  room.add(dome);
  const panel = (w: number, h: number, x: number, y: number, z: number, power: number, tint = [1, 1, 1]) => {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    );
    m.material.color.setRGB(power * tint[0], power * tint[1], power * tint[2]);
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    room.add(m);
  };
  panel(7, 9, -9, 7, 9, 5.2); // đèn chính, trái phía trước
  panel(2.2, 12, 13, 3, 3, 4.2, [0.86, 0.94, 1.1]); // viền phải
  panel(2.4, 12, -13, 3, -5, 4.4); // viền trái phía sau
  panel(12, 5, 0, 14, -2, 3.2); // đèn trần
  panel(9, 1.6, 4, -3, 14, 0.9);
  const gen = new THREE.PMREMGenerator(renderer);
  const map = gen.fromScene(room, 0.025, 0.1, 60).texture;
  gen.dispose();
  return map;
}

export type Shot = {
  x: number;
  y: number;
  z: number;
  w: number;
  h: number;
  pitch: number;
  az?: number;
  roll?: number;
};
export type Foot = { hx: number; hz: number; r: number };

export function createStage(canvas: HTMLCanvasElement | OffscreenCanvas) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: true,
    alpha: true, // mép dưới tan vào trang
    powerPreference: 'high-performance',
  });
  renderer.autoClear = false;
  renderer.localClippingEnabled = true; // bức tường mọc lên từ mặt bàn
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.toneMappingExposure = 1;

  const scene = new THREE.Scene(),
    world = new THREE.Group();
  scene.add(world);
  scene.environment = studio(renderer);
  const key = new THREE.DirectionalLight('#fff', 2);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#cfe0ff', 1);
  rim.position.set(4.5, 3.4, -5);
  scene.add(rim);
  const camera = new THREE.PerspectiveCamera(26, 1, 0.12, 120);

  // Trời
  const flat = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1),
    quad = new THREE.PlaneGeometry(2, 2);
  const u = {
    top: { value: raw('#000') },
    mid: { value: raw('#000') },
    low: { value: raw('#000') },
    cloud: { value: raw('#000') },
    ground: { value: raw('#fff') },
    glow: { value: raw('#ffdcae') },
    sun: { value: 0 },
    stars: { value: 0 },
    drift: { value: 0 },
    span: { value: 0.24 },
    inv: { value: new THREE.Matrix4() },
    res: { value: new THREE.Vector2(1, 1) },
    fade: { value: 60 },
    melt: { value: 100 },
    boxA: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, 0.5, 0.5)) },
    boxB: { value: [0, 1, 2].map(() => new THREE.Vector4(1, 0, 0.1, 0)) },
    soft: { value: [1, 1, 1] },
    shade: { value: 0.5 },
    shadeColor: { value: raw('#47658c') },
    mirror: { value: 0.2 },
    wave: { value: new THREE.Vector4(0, 0, 0, 0) },
    waveColor: { value: raw('#1e8fe6') },
    waveR: { value: 0.5 },
    reach: { value: 6 },
    // vòng thời gian quanh chân máy: (số vạch, sáng tới vạch nào, độ hiện, độ rực) và (tâm x, tâm z, bán kính, nửa bề dày)
    dial: { value: new THREE.Vector4(31, 0, 0, 0) },
    dialAt: { value: new THREE.Vector4(0, 0, 1.3, 0.036) },
    dialOn: { value: raw('#1e8fe6') },
    dialOff: { value: raw('#c3cfe0') },
    sunCast: { value: new THREE.Vector4(0, -1, 1, 0) }, // bóng thân máy đổ theo mặt trời: hướng, chiều dài, độ đậm
  };
  const sky = new THREE.Scene();
  sky.add(
    new THREE.Mesh(
      quad,
      new THREE.ShaderMaterial({
        uniforms: u,
        depthTest: false,
        depthWrite: false,
        vertexShader:
          'uniform mat4 inv; varying vec3 dir; void main(){ vec4 a=inv*vec4(position.xy,1.,1.); dir=a.xyz/a.w-cameraPosition*0.; gl_Position=vec4(position.xy,0.,1.); }',
        fragmentShader: `uniform vec3 top,mid,low,cloud,ground,glow; uniform float sun,stars,drift,span; varying vec3 dir; ${NOISE}
      void main(){ vec3 d=normalize(dir); float e=max(d.y,0.)/span;
        vec3 c=mix(low,mid,smoothstep(0.,.5,e)); c=mix(c,top,smoothstep(.36,1.15,e));
        float az=atan(d.x,-d.z);
        c=mix(c,glow,sun*exp(-pow((az-.18)*2.4,2.))*exp(-max(e,0.)*2.6));
        float f=fbm(vec2(az*3.1+drift,e*2.6+drift*.15)); float g=fbm(vec2(az*7.+drift*1.7+4.,e*5.2));
        float m=smoothstep(.42,.8,f*.72+g*.34)*smoothstep(.02,.3,e)*(1.-smoothstep(.45,1.05,e));
        c=mix(c,cloud,m*.72);
        if(stars>.01){ vec2 s=vec2(az,d.y)*96.; vec2 i=floor(s); float h=hash(i); vec2 o=fract(s)-.5-(vec2(hash(i+3.1),hash(i+7.7))-.5)*.7;
          c+=stars*step(.9,h)*(1.-smoothstep(.02,.07,length(o)))*(.35+.65*hash(i+1.3))*smoothstep(.12,.5,e)*(1.-m); }
        c+=(hash(gl_FragCoord.xy*.37)-.5)/255.; gl_FragColor=vec4(c,1.); }`,
      }),
    ),
  );

  // Mặt bàn
  const floorScene = new THREE.Scene();
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(160, 160),
    new THREE.ShaderMaterial({
      uniforms: u,
      transparent: true,
      depthTest: false,
      depthWrite: false,
      vertexShader:
        'varying vec3 w; void main(){ vec4 p=modelMatrix*vec4(position,1.); w=p.xyz; gl_Position=projectionMatrix*viewMatrix*p; }',
      fragmentShader: `uniform vec3 low,ground,shadeColor,waveColor,dialOn,dialOff; uniform vec4 boxA[3],boxB[3],wave,dial,dialAt,sunCast; uniform float soft[3],shade,mirror,fade,waveR,reach; varying vec3 w; ${NOISE}
      float box(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
      void main(){ float far=length(w.xz-cameraPosition.xz)/reach;
        vec3 c=mix(ground,low,smoothstep(.9,2.6,far));
        float occ=0.,near=9.;
        for(int i=0;i<3;i++){ vec2 p=w.xz-boxA[i].xy; p=vec2(p.x*boxB[i].x-p.y*boxB[i].y,p.x*boxB[i].y+p.y*boxB[i].x);
          float d=box(p,boxA[i].zw,boxB[i].z),o=max(d,0.),s=soft[i];
          float a=boxB[i].w*(.62*exp(-o/(.05*s))+.38*exp(-o*o/(.16*s*s))*.9);
          occ=1.-(1.-occ)*(1.-clamp(a,0.,1.)); if(boxB[i].w>.02) near=min(near,o); }
        if(wave.w>.001){ float r=length(w.xz-wave.xy)-waveR; float k=0.;
          for(int i=0;i<5;i++){ float ph=fract(wave.z+float(i)*.2); float R=ph*6.4; float wd=.018+.03*ph; k+=smoothstep(wd,0.,abs(r-R))*(1.-ph)*(1.-ph)*smoothstep(0.,.08,ph); }
          c=mix(c,waveColor,clamp(k*wave.w,0.,1.)); }
        if(dial.z>.001){ vec2 p=w.xz-dialAt.xy; float r=length(p),n=dial.x,a=fract(atan(-p.x,p.y)/6.2831853+1.)*n,s=floor(a),len=6.2831853*dialAt.z/n;
          float gap=n<4.5?.07:min(len*.17,.075),rr=dialAt.w; vec2 q=vec2((abs(a-s-.5)-.5)*len+gap+rr,abs(r-dialAt.z)-dialAt.w+rr);
          float d=length(max(q,0.))+min(max(q.x,q.y),0.)-rr,px=max(fwidth(r),.0015),k=1.-smoothstep(-px*.5,px*.8,d);
          float on=n<4.5?smoothstep(0.,.02,dial.y-a):clamp(dial.y-s,0.,1.),halo=exp(-max(d,0.)*mix(20.,8.,dial.w))*on;
          c=mix(c,dialOn,halo*mix(.16,.5,dial.w)*dial.z); c=mix(c,mix(dialOff,dialOn,on),k*dial.z); }
        if(sunCast.w>.001){ vec2 p=w.xz-boxA[0].xy; float t=dot(p,sunCast.xy),e=abs(dot(p,vec2(-sunCast.y,sunCast.x)))-.5,b=.02+.16*clamp(t/sunCast.z,0.,1.);
          occ=1.-(1.-occ)*(1.-sunCast.w*(1.-smoothstep(-b,b,e))*(1.-smoothstep(sunCast.z-b*2.4,sunCast.z+b*1.6,t))*smoothstep(-.2,.15,t)); }
        c=mix(c,shadeColor,occ*shade);
        float edge=smoothstep(0.,fade,gl_FragCoord.y);
        float al=(1.-mirror*exp(-near*1.5))*(1.-smoothstep(1.5,3.4,far));
        c+=(hash(gl_FragCoord.xy*.41)-.5)/255.;
        gl_FragColor=vec4(mix(ground,c,edge),mix(1.,al,edge)); }`,
    }),
  );
  floor.rotation.x = -Math.PI / 2;
  floorScene.add(floor);

  // Mép dưới tan dần vào nền trang (`edge.ts`): nhân màu và độ đục của những gì đã vẽ với 0 → 1, chỉ trên dải `melt` px cuối.
  const melt = new THREE.Scene();
  melt.add(
    new THREE.Mesh(
      quad,
      new THREE.ShaderMaterial({
        uniforms: u,
        transparent: true,
        depthTest: false,
        depthWrite: false,
        blending: THREE.CustomBlending,
        blendSrc: THREE.ZeroFactor,
        blendDst: THREE.SrcAlphaFactor,
        vertexShader:
          'uniform float melt; uniform vec2 res; void main(){ gl_Position=vec4(position.x,(position.y+1.)*melt/res.y-1.,0.,1.); }',
        fragmentShader:
          'uniform float melt; void main(){ float t=clamp(gl_FragCoord.y/melt,0.,1.); gl_FragColor=vec4(0.,0.,0.,t*t*t*(t*(t*6.-15.)+10.)); }',
      }),
    ),
  );

  const state = { hour: 8, dark: 0, height: 1, inset: 0, dist: 1 },
    sunAt = new THREE.Vector3();
  const ON = [raw('#1e8fe6'), raw('#6fd0ff')],
    OFF = [raw('#c3cfe0'), raw('#2b3c69')];
  const look = blankLook(),
    mild = blankLook(),
    dusk = lookAt(CALM.from, blankLook()),
    dawn = lookAt(CALM.to, blankLook());
  const SHADE = [raw('#5d7ea8'), raw('#02040c')];
  // sun 0..1: đèn chính đi theo mặt trời (6 giờ bên phải, 18 giờ bên trái) để bóng máy quét qua mặt bàn như đồng hồ nắng
  // calm 0..1: đêm trôi nhanh thì trời chỉ ngả vàng (`CALM`), không tối.
  function setHour(h: number, sun = 0, calm = 0) {
    state.hour = h;
    lookAt(h, look);
    const late = h > CALM.from || h < CALM.to;
    if (calm && late) {
      const gone = (h < CALM.to ? h + 24 : h) - CALM.from;
      mixLook(look, look, mixLook(mild, dusk, dawn, gone / (24 + CALM.to - CALM.from)), calm);
    }
    for (const k of TINTS) u[k].value.copy(look[k]);
    key.color.copy(look.key);
    key.intensity = look.keyI;
    scene.environmentIntensity = look.env;
    u.sun.value = look.sun;
    // mặt bàn sang tối trong nửa giờ lúc hoàng hôn, để chữ luôn đủ tương phản
    const n =
      (1 - calm) *
      (h < 12 ? 1 - THREE.MathUtils.smoothstep(h, 4, 4.7) : THREE.MathUtils.smoothstep(h, 18.35, 18.85));
    state.dark = n;
    u.ground.value.copy(DAY).lerp(NIGHT, n);
    u.stars.value =
      0.8 *
      (1 - calm) *
      (h < 12 ? 1 - THREE.MathUtils.smoothstep(h, 2.5, 4.4) : THREE.MathUtils.smoothstep(h, 18.9, 20.5));
    u.shade.value = 0.62 + 0.3 * n;
    u.shadeColor.value.copy(SHADE[0]).lerp(SHADE[1], n);
    u.mirror.value = 0.16 + 0.2 * n;
    // ban ngày đèn từ trên trái, ban đêm ánh sáng xiên từ bên trái và viền sau lưng
    key.position.set(
      -3.4 - 2.2 * n + 0.75 * Math.sin(((h - 12) / 12) * Math.PI),
      5.2 - 2.4 * n,
      4.2 - 1.6 * n,
    );
    rim.intensity = 0.7 + 3.2 * n;
    u.dialOn.value.copy(ON[0]).lerp(ON[1], n);
    u.dialOff.value.copy(OFF[0]).lerp(OFF[1], n);
    u.dial.value.w = n;
    const turn = ((h - 6) / 12) * Math.PI,
      high = Math.sin(turn),
      day = sun * THREE.MathUtils.smoothstep(high, 0.02, 0.3);
    key.position.lerp(sunAt.set(Math.cos(turn) * 5, 1.5 + 4.4 * Math.max(high, 0), 3), day);
    const flat = Math.hypot(key.position.x, key.position.z);
    u.sunCast.value.set(
      -key.position.x / flat,
      -key.position.z / flat,
      Math.min((2.07 * flat) / key.position.y, 3.4),
      0.5 * day,
    );
  }

  const target = new THREE.Vector3(),
    v = new THREE.Vector3(),
    proj = new THREE.Matrix4();
  // shot: { at: [x, y, z], w, h, pitch, az } — w × h là khung phải nằm trọn trong hình (đơn vị 10 cm)
  function frame({ x, y, z, w, h, pitch, az = 0, roll = 0 }: Shot) {
    const tan = Math.tan((camera.fov * Math.PI) / 360);
    // khung cao hay khung rộng quyết định khoảng cách: chỗ hai bên bằng nhau thì chuyển êm, máy quay không khựng
    const tall = (h / 2 / tan) * (state.height / (state.height - state.inset)),
      wide = w / 2 / tan / camera.aspect;
    const dist = (tall + wide + Math.hypot(tall - wide, 0.03 * (tall + wide))) / 2;
    target.set(x, y, z);
    const p = (pitch * Math.PI) / 180,
      a = (az * Math.PI) / 180;
    v.set(Math.sin(a) * Math.cos(p), Math.sin(p), Math.cos(a) * Math.cos(p)).multiplyScalar(dist);
    camera.position.copy(target).add(v);
    camera.position.y = Math.max(camera.position.y, 0.06);
    camera.lookAt(target);
    camera.rotateZ((roll * Math.PI) / 180);
    camera.updateMatrixWorld();
    state.dist = dist;
    u.reach.value = dist;
  }

  function shadow(i: number, x: number, z: number, yaw: number, foot: Foot, strength: number, soft = 1) {
    u.boxA.value[i].set(x, z, foot.hx, foot.hz);
    u.boxB.value[i].set(Math.cos(yaw), Math.sin(yaw), foot.r, strength);
    u.soft.value[i] = soft;
  }

  // width × height: sân khấu nhìn thấy; hình vẽ cao hơn `SPILL` px, phần đó tan vào vùng chữ. inset: phần trên bị thanh đầu trang che, hình dời
  // xuống nửa khoảng đó
  function resize(width: number, height: number, dpr: number, inset = 0) {
    state.height = height;
    state.inset = inset;
    const full = height + SPILL;
    camera.setViewOffset(width, height, 0, -inset / 2, width, full);
    renderer.setPixelRatio(dpr);
    renderer.setSize(width, full, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    u.res.value.set(width * dpr, full * dpr);
    u.fade.value = (Math.min(height * 0.16, 90) + SPILL) * dpr;
    u.melt.value = Math.min(MELT, SPILL + height * 0.1) * dpr;
  }

  const gl = renderer.getContext();
  /**
   * Trời → hình phản chiếu trên mặt bàn → mặt bàn → máy. Hình phản chiếu nằm ở nửa xa của bộ đệm chiều sâu, máy ở nửa gần: không phải xoá
   * bộ đệm giữa chừng (xoá giữa chừng làm GPU điện thoại phải cất rồi lấy lại cả khung hình).
   */
  function render() {
    renderer.clear();
    proj.copy(camera.matrixWorld).setPosition(0, 0, 0).multiply(camera.projectionMatrixInverse);
    u.inv.value.copy(proj);
    renderer.render(sky, flat);
    gl.depthRange(0.5, 1);
    world.scale.y = -1;
    renderer.render(scene, camera);
    world.scale.y = 1;
    gl.depthRange(0, 0.5);
    renderer.render(floorScene, camera);
    renderer.render(scene, camera);
    gl.depthRange(0, 1);
    renderer.render(melt, flat);
  }

  /**
   * Dựng sẵn mọi thứ sẽ xuất hiện trong trang (dịch shader, nạp hình và khối lên GPU) lúc app còn che lớp chờ — khách cuộn tới đâu cũng không
   * phải dựng giữa chừng.
   */
  async function warm(maps: readonly THREE.Texture[]) {
    const hidden: THREE.Object3D[] = [],
      culled: THREE.Object3D[] = [];
    world.traverse((o) => {
      if (!o.visible) hidden.push(o);
      if (o.frustumCulled) culled.push(o);
      o.visible = true;
      o.frustumCulled = false;
    });
    maps.forEach((m) => renderer.initTexture(m));
    await renderer.compileAsync(scene, camera);
    render();
    for (const o of hidden) o.visible = false;
    for (const o of culled) o.frustumCulled = true;
  }

  setHour(8);
  return { renderer, world, camera, uniforms: u, state, setHour, frame, shadow, resize, render, warm };
}
