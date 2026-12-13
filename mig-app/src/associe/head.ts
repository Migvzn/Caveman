import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* La tête de l'associé : un buste de dessin animé 3D construit en code (aucun modèle à télécharger).
   Tout est piloté par une « pose » lissée : bouche, sourcils, paupières, regard, port de tête. */

export type Emotion = 'neutre' | 'content' | 'reflechit' | 'ecoute' | 'surpris' | 'serieux';
export type Mouth = { open: number; wide: number };

type Pose = {
  smile: number;
  open: number;
  wide: number;
  browL: number;
  browR: number;
  browTilt: number;
  lid: number;
  squint: number;
  gx: number;
  gy: number;
  roll: number;
  pitch: number;
  yaw: number;
};

const REST: Pose = { smile: 0.3, open: 0, wide: 0, browL: 0, browR: 0, browTilt: 0, lid: 0.8, squint: 0.1, gx: 0, gy: 0, roll: 0, pitch: 0, yaw: 0 };

const PRESETS: Record<Emotion, Partial<Pose>> = {
  neutre: {},
  content: { smile: 0.95, open: 0.14, squint: 0.6, browL: 0.3, browR: 0.3, lid: 0.78 },
  reflechit: { smile: -0.05, wide: -0.35, browL: 0.55, browR: -0.2, gx: 0.5, gy: 0.4, roll: 0.09, lid: 0.76 },
  ecoute: { smile: 0.16, browL: 0.32, browR: 0.32, lid: 0.96, pitch: 0.07, roll: -0.05 },
  surpris: { smile: 0, open: 0.38, wide: -0.5, browL: 0.95, browR: 0.95, lid: 1, squint: 0 },
  serieux: { smile: -0.3, browL: -0.3, browR: -0.3, browTilt: 0.75, lid: 0.7, squint: 0.3 },
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const gauss = (dx: number, dy: number, dz: number, r: number) => Math.exp(-(dx * dx + dy * dy + dz * dz) / (r * r));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* Forme du crâne : on part d'une direction sur la sphère et on sculpte mâchoire, menton, pommettes, orbites. */
function skull(x: number, y: number, z: number, out: THREE.Vector3) {
  let px = x * 0.9;
  let py = y * 1.1;
  let pz = z * (z > 0 ? 0.97 : 1.05);
  /* Mâchoire carrée : on élargit le bas du visage et on garde un menton large. */
  const jaw = Math.exp(-((y + 0.52) * (y + 0.52)) / 0.1);
  px *= 1 + 0.13 * jaw + 0.27 * sm(-0.62, -0.93, y);
  const chin = sm(-0.45, -0.92, y);
  py -= 0.07 * chin * sm(-0.4, 0.5, z);
  py += 0.05 * sm(-0.8, -1, y);
  pz += 0.12 * chin * sm(-0.2, 0.45, z);
  /* Creux sous la pommette, pour un visage plus âgé */
  const hollow = gauss(Math.abs(x) - 0.62, y + 0.34, z - 0.6, 0.2);
  px -= Math.sign(x) * 0.03 * hollow;
  pz -= 0.02 * hollow;
  const cheek = gauss(Math.abs(x) - 0.6, y + 0.08, z - 0.62, 0.34);
  px += Math.sign(x) * 0.035 * cheek;
  pz += 0.03 * cheek;
  if (z > 0.3) pz += 0.03 * Math.exp(-((y - 0.33) * (y - 0.33)) / 0.02) * sm(0.3, 0.8, z);
  const socket = gauss(Math.abs(x) - 0.34, y - 0.14, z - 0.93, 0.2);
  pz -= 0.055 * socket;
  return out.set(px, py, pz);
}

function surf(x: number, y: number, z: number, lift = 0) {
  const l = Math.hypot(x, y, z);
  const v = skull(x / l, y / l, z / l, new THREE.Vector3());
  return v.addScaledVector(new THREE.Vector3(x / l, y / l, z / l), lift);
}

/* Ligne d'implantation des cheveux : hauteur (y de la direction) selon l'angle autour de la tête, 0 = face. */
const HAIRLINE: [number, number][] = [
  [0, 0.655],
  [0.3, 0.67],
  [0.6, 0.745],
  [0.82, 0.66],
  [1.0, 0.32],
  [1.2, -0.02],
  [1.38, 0.06],
  [1.57, 0.25],
  [1.8, 0.1],
  [2.1, -0.3],
  [2.5, -0.45],
  [Math.PI, -0.48],
];
function hairline(a: number) {
  for (let i = 1; i < HAIRLINE.length; i++) {
    if (a <= HAIRLINE[i][0]) {
      const [a0, h0] = HAIRLINE[i - 1];
      const [a1, h1] = HAIRLINE[i];
      return lerp(h0, h1, sm(a0, a1, a));
    }
  }
  return HAIRLINE[HAIRLINE.length - 1][1];
}

function fixSphereSeam(geo: THREE.BufferGeometry, w: number, h: number) {
  const n = geo.attributes.normal as THREE.BufferAttribute;
  for (let j = 0; j <= h; j++) {
    const a = j * (w + 1);
    const b = a + w;
    const x = n.getX(a) + n.getX(b);
    const y = n.getY(a) + n.getY(b);
    const z = n.getZ(a) + n.getZ(b);
    const l = Math.hypot(x, y, z) || 1;
    n.setXYZ(a, x / l, y / l, z / l);
    n.setXYZ(b, x / l, y / l, z / l);
  }
}

function eyeTexture() {
  const W = 1024;
  const H = 512;
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#f7f1ec';
  g.fillRect(0, 0, W, H);
  const cx = W * 0.25;
  const cy = H * 0.5;
  const shade = g.createRadialGradient(cx, cy, 120, cx, cy, 300);
  shade.addColorStop(0, 'rgba(210,150,140,0)');
  shade.addColorStop(1, 'rgba(190,120,110,.55)');
  g.fillStyle = shade;
  g.fillRect(0, 0, W, H);
  const R = 92;
  const iris = g.createRadialGradient(cx, cy, 8, cx, cy, R);
  iris.addColorStop(0, '#b9d2df');
  iris.addColorStop(0.45, '#6f9bb6');
  iris.addColorStop(0.82, '#3c627c');
  iris.addColorStop(1, '#16242f');
  g.fillStyle = iris;
  g.beginPath();
  g.arc(cx, cy, R, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(20,40,55,.35)';
  g.lineWidth = 2;
  for (let i = 0; i < 64; i++) {
    const a = (i / 64) * Math.PI * 2;
    g.beginPath();
    g.moveTo(cx + Math.cos(a) * R * 0.46, cy + Math.sin(a) * R * 0.46);
    g.lineTo(cx + Math.cos(a) * R * 0.94, cy + Math.sin(a) * R * 0.94);
    g.stroke();
  }
  g.fillStyle = '#07090b';
  g.beginPath();
  g.arc(cx, cy, R * 0.44, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.96)';
  g.beginPath();
  g.ellipse(cx - R * 0.36, cy - R * 0.4, R * 0.2, R * 0.15, -0.5, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = 'rgba(255,255,255,.5)';
  g.beginPath();
  g.arc(cx + R * 0.4, cy + R * 0.42, R * 0.08, 0, Math.PI * 2);
  g.fill();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

const MOUTH_N = 36;
const MOUTH_M = 8;

export class AssocieHead {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  private root = new THREE.Group();
  private pivot = new THREE.Group();
  private torso = new THREE.Group();

  private headGeo!: THREE.BufferGeometry;
  private headBase!: Float32Array;
  private jawW!: Float32Array;
  private lastJaw = -1;

  private eyes: THREE.Mesh[] = [];
  private lidsUp: THREE.Mesh[] = [];
  private lidsLow: THREE.Mesh[] = [];
  private brows: THREE.Group[] = [];
  private browHome: THREE.Vector3[] = [];

  private lipGeo!: THREE.BufferGeometry;
  private inGeo!: THREE.BufferGeometry;
  private teeth!: THREE.Mesh;
  private tongue!: THREE.Mesh;

  private pose: Pose = { ...REST };
  private emotion: Emotion = 'neutre';
  private look = { x: 0, y: 0 };
  private saccade = { x: 0, y: 0, next: 1 };
  private blink = { t: 0, next: 2.2, double: false };
  private nodT = -1;
  private time = 0;
  private raf = 0;
  private last = 0;
  private compact: boolean;
  private calm: boolean;
  private disposables: { dispose: () => void }[] = [];

  /** Renvoie la forme de bouche voulue pendant qu'il parle, sinon null. */
  mouthSource: (() => Mouth | null) | null = null;

  constructor(canvas: HTMLCanvasElement, opts: { compact?: boolean; calm?: boolean } = {}) {
    this.compact = !!opts.compact;
    this.calm = !!opts.calm;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, stencil: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    this.scene.environment = env;
    this.scene.environmentIntensity = 0.3;
    pmrem.dispose();
    this.disposables.push(env);

    this.lights();
    this.scene.add(this.root);
    this.root.add(this.torso, this.pivot);
    this.pivot.position.set(0, -0.82, -0.12);
    this.buildTorso();
    this.buildHead();
    this.buildFace();
    this.buildMouth();

    if (this.compact) {
      this.camera.position.set(0, 0.22, 7);
      this.camera.lookAt(0, 0.22, 0);
      this.camera.fov = 24;
    } else {
      this.camera.position.set(0, 0.02, 8);
      this.camera.lookAt(0, -0.2, 0);
    }
    this.frame(0.016);
  }

  private keep<T extends { dispose: () => void }>(x: T) {
    this.disposables.push(x);
    return x;
  }

  private lights() {
    const key = new THREE.DirectionalLight(0xfff0e0, 2.5);
    key.position.set(-2.6, 2.6, 4.2);
    const fill = new THREE.DirectionalLight(0x9db4d6, 0.7);
    fill.position.set(3.2, 0.4, 3);
    const rim = new THREE.DirectionalLight(0xff9460, 4.2);
    rim.position.set(2.8, 1.6, -3);
    const rim2 = new THREE.DirectionalLight(0xffd8c0, 1.7);
    rim2.position.set(-3.2, 2.2, -2.6);
    const amb = new THREE.HemisphereLight(0xffe8d8, 0x2a1c18, 0.32);
    this.scene.add(key, fill, rim, rim2, amb);
  }

  private skin() {
    return this.keep(
      new THREE.MeshPhysicalMaterial({ color: 0xffffff, vertexColors: true, roughness: 0.52, sheen: 0.7, sheenColor: new THREE.Color(0xff9a78), sheenRoughness: 0.45, clearcoat: 0.06, clearcoatRoughness: 0.6 }),
    );
  }

  private plainSkin(hex = 0xe0a686) {
    return this.keep(new THREE.MeshPhysicalMaterial({ color: hex, roughness: 0.52, sheen: 0.7, sheenColor: new THREE.Color(0xff9a78), sheenRoughness: 0.45 }));
  }

  private buildHead() {
    const W = 96;
    const H = 72;
    const geo = this.keep(new THREE.SphereGeometry(1, W, H));
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const n = pos.count;
    const col = new Float32Array(n * 3);
    this.jawW = new Float32Array(n);
    const v = new THREE.Vector3();
    const base = new THREE.Color(0xd99c7b);
    const blush = new THREE.Color(0xcf7558);
    const shadow = new THREE.Color(0xb98266);
    const stubble = new THREE.Color(0xa58d84);
    const c = new THREE.Color();
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      skull(x, y, z, v);
      pos.setXYZ(i, v.x, v.y, v.z);
      this.jawW[i] = sm(-0.3, -0.72, y) * sm(-0.5, 0.3, z);
      const b = 0.55 * gauss(Math.abs(x) - 0.52, y + 0.2, z - 0.72, 0.26) + 0.3 * gauss(x, y + 0.15, z - 1, 0.2);
      const s = 0.5 * sm(-0.5, -1, y) + 0.35 * gauss(Math.abs(x) - 0.34, y - 0.14, z - 0.93, 0.24);
      /* Ombre de barbe grise sur la mâchoire et la lèvre supérieure */
      const beard = sm(0.1, 0.6, z) * (sm(-0.3, -0.5, y) * (1 - 0.6 * gauss(x, y + 0.5, z - 0.87, 0.2)) + 0.5 * gauss(x, y + 0.36, z - 0.93, 0.16));
      c.copy(base).lerp(shadow, clamp(s)).lerp(blush, clamp(b)).lerp(stubble, clamp(beard) * 0.5);
      col[i * 3] = c.r;
      col[i * 3 + 1] = c.g;
      col[i * 3 + 2] = c.b;
    }
    geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
    geo.computeVertexNormals();
    fixSphereSeam(geo, W, H);
    this.headGeo = geo;
    this.headBase = (pos.array as Float32Array).slice();
    const head = new THREE.Mesh(geo, this.skin());
    head.position.set(0, 0.82, 0.12);
    head.name = 'head';
    this.pivot.add(head);
    this.head = head;

    /* Cheveux argentés coiffés en arrière : une nappe qui part de la ligne d'implantation et monte au sommet. */
    const A = 144;
    const T = 26;
    const hp: number[] = [];
    const idx: number[] = [];
    for (let i = 0; i <= A; i++) {
      const az = (i / A) * Math.PI * 2 - Math.PI;
      const a = Math.abs(az);
      const y0 = hairline(a);
      const e0 = Math.asin(y0);
      const front = sm(1.15, 0.45, a);
      for (let j = 0; j <= T; j++) {
        const t = j / T;
        const e = lerp(e0, Math.PI / 2, t);
        const dx = Math.sin(az) * Math.cos(e);
        const dy = Math.sin(e);
        const dz = Math.cos(az) * Math.cos(e);
        skull(dx, dy, dz, v);
        const grow = sm(0, 0.16, t);
        const top = gauss(dx - 0.12, dy - 0.78, dz - 0.5, 0.62);
        /* Volume : court sur les côtés, gonflé sur le dessus, avec une vague coiffée vers l'arrière et de côté. */
        const sweep = Math.sin(az * 1.0 + 0.5);
        let th = 0.01 + grow * (0.05 + 0.13 * top + 0.13 * front * (1 - sm(0.3, 0.9, t)) + 0.03 * sweep * top);
        th += 0.022 * Math.sin(az * 30 + t * 9 + Math.sin(az * 3) * 2) * grow * (0.35 + 0.65 * front);
        th += 0.01 * Math.sin(az * 71 + t * 4) * grow;
        hp.push(v.x + dx * th + 0.04 * top * grow, v.y + dy * th + 0.05 * top, v.z + dz * th);
      }
    }
    for (let i = 0; i < A; i++) {
      for (let j = 0; j < T; j++) {
        const p = i * (T + 1) + j;
        const q = p + T + 1;
        idx.push(p, q, p + 1, p + 1, q, q + 1);
      }
    }
    const hgeo = this.keep(new THREE.BufferGeometry());
    hgeo.setAttribute('position', new THREE.Float32BufferAttribute(hp, 3));
    hgeo.setIndex(idx);
    hgeo.computeVertexNormals();
    const hn = hgeo.attributes.normal as THREE.BufferAttribute;
    for (let j = 0; j <= T; j++) {
      const a = j;
      const b = A * (T + 1) + j;
      const nx = hn.getX(a) + hn.getX(b);
      const ny = hn.getY(a) + hn.getY(b);
      const nz = hn.getZ(a) + hn.getZ(b);
      const l = Math.hypot(nx, ny, nz) || 1;
      hn.setXYZ(a, nx / l, ny / l, nz / l);
      hn.setXYZ(b, nx / l, ny / l, nz / l);
    }
    const hair = new THREE.Mesh(hgeo, this.keep(new THREE.MeshPhysicalMaterial({ color: 0x8f949c, roughness: 0.46, metalness: 0.25, sheen: 0.35, sheenColor: new THREE.Color(0xdfe6f0), sheenRoughness: 0.35, side: THREE.DoubleSide })));
    head.add(hair);

    /* Oreilles */
    const earGeo = this.keep(new THREE.SphereGeometry(1, 24, 18));
    const inner = this.plainSkin(0xb9735c);
    const outer = this.plainSkin(0xdb9c80);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, outer);
      ear.position.set(s * 0.93, 0.02, -0.03);
      ear.scale.set(0.09, 0.2, 0.14);
      ear.rotation.set(0, s * -0.35, s * -0.1);
      const dent = new THREE.Mesh(earGeo, inner);
      dent.position.set(s * 0.975, 0.02, 0.0);
      dent.scale.set(0.05, 0.13, 0.08);
      dent.rotation.copy(ear.rotation);
      head.add(ear, dent);
    }
  }

  private head!: THREE.Mesh;

  private buildFace() {
    const head = this.head;
    const skin = this.plainSkin();

    /* Nez */
    const ball = this.keep(new THREE.SphereGeometry(1, 28, 20));
    const noseMat = this.plainSkin(0xdc9a7e);
    const tip = new THREE.Mesh(ball, noseMat);
    tip.position.set(0, -0.15, 0.985);
    tip.scale.set(0.15, 0.125, 0.16);
    tip.renderOrder = 4;
    const bridge = new THREE.Mesh(this.keep(new THREE.CapsuleGeometry(0.075, 0.26, 6, 16)), skin);
    bridge.position.set(0, 0.03, 0.935);
    bridge.rotation.x = -0.22;
    head.add(tip, bridge);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(ball, noseMat);
      wing.position.set(s * 0.105, -0.19, 0.93);
      wing.scale.set(0.075, 0.065, 0.085);
      head.add(wing);
    }

    /* Yeux, paupières, cils */
    const tex = this.keep(eyeTexture());
    const eyeMat = this.keep(new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.06, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.6 }));
    const R = 0.21;
    const eyeGeo = this.keep(new THREE.SphereGeometry(R, 40, 28));
    const upGeo = this.keep(new THREE.SphereGeometry(R * 1.07, 36, 14, 0, Math.PI * 2, 0, Math.PI / 2));
    const lowGeo = this.keep(new THREE.SphereGeometry(R * 1.045, 36, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2));
    const lashGeo = this.keep(new THREE.TorusGeometry(R * 1.07, 0.011, 6, 30, Math.PI));
    const lashMat = this.keep(new THREE.MeshStandardMaterial({ color: 0x3a2a26, roughness: 0.6 }));
    const lidMat = this.plainSkin(0xd79879);
    for (const s of [-1, 1]) {
      const g = new THREE.Group();
      g.position.set(s * 0.335, 0.15, 0.755);
      const eye = new THREE.Mesh(eyeGeo, eyeMat);
      const up = new THREE.Mesh(upGeo, lidMat);
      const lash = new THREE.Mesh(lashGeo, lashMat);
      lash.rotation.x = Math.PI / 2;
      up.add(lash);
      const low = new THREE.Mesh(lowGeo, lidMat);
      g.add(eye, up, low);
      head.add(g);
      this.eyes.push(eye);
      this.lidsUp.push(up);
      this.lidsLow.push(low);
    }

    /* Sourcils : un boudin gris qui suit le front, dans un groupe qui pivote sur son centre. */
    const browMat = this.keep(new THREE.MeshStandardMaterial({ color: 0x6d7178, roughness: 0.6 }));
    for (const s of [-1, 1]) {
      const pts = [
        surf(s * 0.12, 0.36, 0.92, 0.04),
        surf(s * 0.26, 0.43, 0.88, 0.045),
        surf(s * 0.41, 0.44, 0.8, 0.045),
        surf(s * 0.55, 0.37, 0.7, 0.03),
      ];
      const mid = pts[1].clone().add(pts[2]).multiplyScalar(0.5);
      const curve = new THREE.CatmullRomCurve3(pts.map((p) => p.clone().sub(mid)));
      const geo = this.keep(new THREE.TubeGeometry(curve, 20, 0.06, 8, false));
      const p = geo.attributes.position as THREE.BufferAttribute;
      for (let i = 0; i < p.count; i++) {
        const ring = Math.floor(i / 9);
        const t = ring / 20;
        const taper = 0.55 + 0.45 * Math.sin(Math.PI * clamp(0.18 + t * 0.75));
        const c = curve.getPoint(t);
        p.setXYZ(i, c.x + (p.getX(i) - c.x) * taper, c.y + (p.getY(i) - c.y) * taper * 0.8, c.z + (p.getZ(i) - c.z) * taper);
      }
      geo.computeVertexNormals();
      const g = new THREE.Group();
      g.position.copy(mid);
      g.add(new THREE.Mesh(geo, browMat));
      for (const end of [pts[0], pts[3]]) {
        const cap = new THREE.Mesh(ball, browMat);
        cap.position.copy(end).sub(mid);
        cap.scale.setScalar(end === pts[0] ? 0.04 : 0.032);
        g.add(cap);
      }
      head.add(g);
      this.brows.push(g);
      this.browHome.push(mid.clone());
    }

    /* Lunettes fines en métal sombre */
    const frameMat = this.keep(new THREE.MeshStandardMaterial({ color: 0x2b2624, roughness: 0.3, metalness: 0.85 }));
    const lensMat = this.keep(new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.07, roughness: 0.02, clearcoat: 1, envMapIntensity: 2, depthWrite: false }));
    const rr = (w: number, h: number, r: number) => {
      const s = new THREE.Shape();
      s.moveTo(-w + r, -h);
      s.lineTo(w - r, -h);
      s.quadraticCurveTo(w, -h, w, -h + r);
      s.lineTo(w, h - r);
      s.quadraticCurveTo(w, h, w - r, h);
      s.lineTo(-w + r, h);
      s.quadraticCurveTo(-w, h, -w, h - r);
      s.lineTo(-w, -h + r);
      s.quadraticCurveTo(-w, -h, -w + r, -h);
      return s;
    };
    const outerS = rr(0.27, 0.2, 0.1);
    outerS.holes.push(rr(0.245, 0.175, 0.085));
    const rimGeo = this.keep(new THREE.ExtrudeGeometry(outerS, { depth: 0.022, bevelEnabled: false, curveSegments: 10 }));
    const lensGeo = this.keep(new THREE.ShapeGeometry(rr(0.245, 0.175, 0.085), 10));
    const glasses = new THREE.Group();
    glasses.position.set(0, 0.14, 1.0);
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(rimGeo, frameMat);
      rim.position.set(s * 0.335, 0, 0);
      rim.rotation.y = s * 0.12;
      const lens = new THREE.Mesh(lensGeo, lensMat);
      lens.position.set(s * 0.335, 0, 0.01);
      lens.rotation.y = s * 0.12;
      lens.renderOrder = 6;
      const temple = new THREE.Mesh(this.keep(new THREE.BoxGeometry(0.022, 0.03, 1.02)), frameMat);
      temple.position.set(s * 0.775, 0.05, -0.5);
      temple.rotation.y = s * -0.33;
      glasses.add(rim, lens, temple);
    }
    const bridgeBar = new THREE.Mesh(this.keep(new THREE.BoxGeometry(0.14, 0.024, 0.022)), frameMat);
    bridgeBar.position.set(0, 0.05, 0.02);
    glasses.add(bridgeBar);
    head.add(glasses);
  }

  private buildMouth() {
    const g = new THREE.Group();
    const p = surf(0, -0.47, 0.88, 0.02);
    g.position.copy(p);
    g.rotation.x = 0.22;
    this.head.add(g);

    const rings = MOUTH_N;
    const lipPos = new Float32Array(rings * MOUTH_M * 3);
    const lipIdx: number[] = [];
    for (let i = 0; i < rings; i++) {
      const i2 = (i + 1) % rings;
      for (let j = 0; j < MOUTH_M; j++) {
        const j2 = (j + 1) % MOUTH_M;
        const a = i * MOUTH_M + j;
        const b = i2 * MOUTH_M + j;
        const c = i2 * MOUTH_M + j2;
        const d = i * MOUTH_M + j2;
        lipIdx.push(a, b, d, b, c, d);
      }
    }
    this.lipGeo = this.keep(new THREE.BufferGeometry());
    this.lipGeo.setAttribute('position', new THREE.BufferAttribute(lipPos, 3));
    this.lipGeo.setIndex(lipIdx);
    const lips = new THREE.Mesh(this.lipGeo, this.keep(new THREE.MeshPhysicalMaterial({ color: 0x9a5346, roughness: 0.45, sheen: 0.5, sheenColor: new THREE.Color(0xffb0a0), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })));
    lips.renderOrder = 3;
    lips.frustumCulled = false;

    const inPos = new Float32Array((rings + 1) * 3);
    const inIdx: number[] = [];
    for (let i = 0; i < rings; i++) inIdx.push(rings, i, (i + 1) % rings);
    this.inGeo = this.keep(new THREE.BufferGeometry());
    this.inGeo.setAttribute('position', new THREE.BufferAttribute(inPos, 3));
    this.inGeo.setIndex(inIdx);
    const inside = new THREE.Mesh(
      this.inGeo,
      this.keep(
        new THREE.MeshBasicMaterial({
          color: 0x2a0a10,
          side: THREE.DoubleSide,
          stencilWrite: true,
          stencilRef: 1,
          stencilFunc: THREE.AlwaysStencilFunc,
          stencilZPass: THREE.ReplaceStencilOp,
          /* Peint par-dessus le menton : la bouche est un creux dessiné, pas une cavité modelée. */
          depthTest: false,
          depthWrite: false,
        }),
      ),
    );
    inside.renderOrder = 1;
    inside.frustumCulled = false;

    const masked = { stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc, stencilFail: THREE.KeepStencilOp, stencilZFail: THREE.KeepStencilOp, stencilZPass: THREE.KeepStencilOp, depthTest: false } as const;
    const tshape = new THREE.Shape();
    const tw = 0.24;
    const thh = 0.095;
    tshape.moveTo(-tw, 0);
    tshape.lineTo(tw, 0);
    tshape.lineTo(tw, -thh + 0.03);
    tshape.quadraticCurveTo(tw, -thh, tw - 0.03, -thh);
    tshape.lineTo(-tw + 0.03, -thh);
    tshape.quadraticCurveTo(-tw, -thh, -tw, -thh + 0.03);
    tshape.closePath();
    this.teeth = new THREE.Mesh(this.keep(new THREE.ShapeGeometry(tshape, 8)), this.keep(new THREE.MeshBasicMaterial({ color: 0xf4eee6, ...masked })));
    this.teeth.renderOrder = 2;
    this.tongue = new THREE.Mesh(this.keep(new THREE.CircleGeometry(0.13, 24)), this.keep(new THREE.MeshBasicMaterial({ color: 0xb9535a, ...masked })));
    this.tongue.renderOrder = 1.5;
    this.tongue.scale.set(1, 0.62, 1);
    g.add(inside, this.teeth, this.tongue, lips);
    this.updateMouth();
  }

  private updateMouth() {
    const { open, wide, smile } = this.pose;
    const o = clamp(open);
    const w = 0.3 * (wide >= 0 ? 1 + 0.2 * wide : 1 + 0.5 * wide) * (1 + 0.14 * Math.max(0, smile) * (1 - o));
    const hu = 0.004 + o * (0.06 + 0.04 * Math.max(0, -wide));
    const hl = 0.004 + o * (0.25 + 0.04 * Math.max(0, -wide));
    const lift = smile * 0.11;
    const lip = this.lipGeo.attributes.position as THREE.BufferAttribute;
    const inn = this.inGeo.attributes.position as THREE.BufferAttribute;
    const P: [number, number, number][] = [];
    for (let i = 0; i < MOUTH_N; i++) {
      const a = (i / MOUTH_N) * Math.PI * 2;
      const u = Math.cos(a);
      const s = Math.sin(a);
      const x = w * u;
      const corner = lift * u * u - 0.012 * (1 - u * u) * Math.sign(smile) * Math.min(1, Math.abs(smile));
      const bow = s > 0 ? -0.006 * Math.exp(-(u * u) / 0.02) + 0.005 * Math.exp(-((Math.abs(u) - 0.3) ** 2) / 0.03) : 0;
      const y = corner + (s > 0 ? s * hu + bow * (1 - o * 0.5) : s * hl);
      const z = -0.48 * x * x - 0.03 * o * (s < 0 ? -s : 0);
      P.push([x, y, z]);
    }
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < MOUTH_N; i++) {
      const p = P[i];
      const q = P[(i + 1) % MOUTH_N];
      const r = P[(i + MOUTH_N - 1) % MOUTH_N];
      let tx = q[0] - r[0];
      let ty = q[1] - r[1];
      const tl = Math.hypot(tx, ty) || 1;
      tx /= tl;
      ty /= tl;
      const nx = ty;
      const ny = -tx;
      const s = Math.sin((i / MOUTH_N) * Math.PI * 2);
      const rad = (s > 0 ? 0.026 : 0.038) * (0.4 + 0.6 * Math.abs(s));
      for (let j = 0; j < MOUTH_M; j++) {
        const b = (j / MOUTH_M) * Math.PI * 2;
        const k = i * MOUTH_M + j;
        lip.setXYZ(k, p[0] + nx * Math.cos(b) * rad, p[1] + ny * Math.cos(b) * rad, p[2] + Math.sin(b) * rad * 0.8);
      }
      inn.setXYZ(i, p[0], p[1], p[2] - 0.004);
      cx += p[0];
      cy += p[1];
    }
    inn.setXYZ(MOUTH_N, cx / MOUTH_N, cy / MOUTH_N, -0.006);
    lip.needsUpdate = true;
    inn.needsUpdate = true;
    this.lipGeo.computeVertexNormals();
    const top = P[Math.round(MOUTH_N / 4)][1];
    const bottom = P[Math.round((MOUTH_N * 3) / 4)][1];
    this.teeth.position.set(0, top + 0.006, -0.002);
    this.teeth.scale.set(Math.min(1, w / 0.27), 1, 1);
    this.tongue.position.set(0, bottom + 0.04, -0.001);
    const tg = sm(0.25, 0.6, o);
    this.tongue.scale.set(Math.min(1.2, w / 0.22) * tg, 0.62 * tg, 1);
  }

  private updateJaw() {
    const o = clamp(this.pose.open);
    if (Math.abs(o - this.lastJaw) < 0.004) return;
    this.lastJaw = o;
    const pos = this.headGeo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const base = this.headBase;
    const w = this.jawW;
    for (let i = 0; i < w.length; i++) {
      if (w[i] === 0) continue;
      arr[i * 3 + 1] = base[i * 3 + 1] - o * 0.15 * w[i];
      arr[i * 3 + 2] = base[i * 3 + 2] - o * 0.025 * w[i];
    }
    pos.needsUpdate = true;
    this.headGeo.computeVertexNormals();
    fixSphereSeam(this.headGeo, 96, 72);
  }

  private buildTorso() {
    const t = this.torso;
    const neck = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.4, 0.5, 1, 32)), this.plainSkin(0xd0937a));
    neck.position.set(0, -1.2, -0.14);
    const suit = this.keep(new THREE.MeshPhysicalMaterial({ color: 0x1c1a1c, roughness: 0.7, sheen: 1, sheenColor: new THREE.Color(0x6a5a55), sheenRoughness: 0.5 }));
    const lapelMat = this.keep(new THREE.MeshPhysicalMaterial({ color: 0x201e20, roughness: 0.62, sheen: 1, sheenColor: new THREE.Color(0x8a7468), sheenRoughness: 0.4, side: THREE.DoubleSide }));
    const shirtMat = this.keep(new THREE.MeshStandardMaterial({ color: 0xf2eee9, roughness: 0.6, side: THREE.DoubleSide }));
    const tieMat = this.keep(new THREE.MeshPhysicalMaterial({ color: 0x9a4f33, roughness: 0.38, sheen: 1, sheenColor: new THREE.Color(0xffb48a), sheenRoughness: 0.3, side: THREE.DoubleSide }));

    const shoulders = new THREE.Mesh(this.keep(new THREE.SphereGeometry(1, 48, 32)), suit);
    shoulders.position.set(0, -2.42, -0.16);
    shoulders.scale.set(1.62, 0.86, 0.86);

    const band = new THREE.Mesh(this.keep(new THREE.CylinderGeometry(0.5, 0.6, 0.34, 40, 1, true)), shirtMat);
    band.position.set(0, -1.5, -0.14);

    const chest = new THREE.Group();
    chest.position.set(0, -1.46, 0.3);
    chest.rotation.x = -0.6;
    const tri = (pts: [number, number][]) => {
      const s = new THREE.Shape();
      s.moveTo(pts[0][0], pts[0][1]);
      for (const p of pts.slice(1)) s.lineTo(p[0], p[1]);
      s.closePath();
      return this.keep(new THREE.ShapeGeometry(s));
    };
    const shirt = new THREE.Mesh(tri([[-0.44, 0.06], [0.44, 0.06], [0, -1.15]]), shirtMat);
    const knot = new THREE.Mesh(tri([[-0.105, -0.06], [0.105, -0.06], [0.07, -0.25], [-0.07, -0.25]]), tieMat);
    knot.position.z = 0.03;
    const blade = new THREE.Mesh(tri([[-0.07, -0.25], [0.07, -0.25], [0.15, -1.2], [-0.15, -1.2]]), tieMat);
    blade.position.z = 0.022;
    chest.add(shirt, knot, blade);
    for (const s of [-1, 1]) {
      const wing = new THREE.Mesh(tri([[s * 0.02, 0.07], [s * 0.47, 0.1], [s * 0.3, -0.33]]), shirtMat);
      wing.position.z = 0.045;
      wing.rotation.y = s * 0.22;
      const lapel = new THREE.Mesh(tri([[s * 0.42, 0.02], [s * 0.6, -0.02], [s * 0.74, -0.34], [s * 0.6, -0.4], [s * 0.66, -0.56], [s * 0.04, -1.24], [s * 0.3, -0.42]]), lapelMat);
      lapel.position.z = 0.05;
      lapel.rotation.y = s * 0.42;
      chest.add(wing, lapel);
    }
    t.add(neck, shoulders, band, chest);
  }

  setEmotion(e: Emotion) {
    this.emotion = e;
  }

  /** Regard voulu, de -1 à 1 sur chaque axe (doigt, inclinaison du téléphone). */
  lookAt(x: number, y: number) {
    this.look.x = clamp(x, -1, 1);
    this.look.y = clamp(y, -1, 1);
  }

  nod() {
    this.nodT = 0;
  }

  resize(w: number, h: number) {
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / Math.max(1, h);
    if (!this.compact) {
      /* Sur un cadre étroit, on recule pour garder les épaules. */
      const a = this.camera.aspect;
      this.camera.position.z = a < 0.8 ? 8 + (0.8 - a) * 5 : 8;
    }
    this.camera.updateProjectionMatrix();
    this.frame(0);
  }

  start() {
    if (this.raf) return;
    this.last = performance.now();
    const loop = (now: number) => {
      this.raf = requestAnimationFrame(loop);
      const dt = Math.min(0.05, (now - this.last) / 1000);
      this.last = now;
      this.frame(dt);
    };
    this.raf = requestAnimationFrame(loop);
  }

  stop() {
    cancelAnimationFrame(this.raf);
    this.raf = 0;
  }

  /** Avance d'un pas et dessine (public pour le banc d'essai). */
  frame(dt: number) {
    this.time += dt;
    const t = this.time;
    const target: Pose = { ...REST, ...PRESETS[this.emotion] };
    const m = this.mouthSource?.() ?? null;
    if (m) {
      target.open = Math.max(target.open * 0.4, m.open);
      target.wide = m.wide;
      target.smile *= 1 - 0.55 * m.open;
    }

    /* Petits mouvements de vie : regard qui saute, tête qui respire. */
    this.saccade.next -= dt;
    if (this.saccade.next <= 0) {
      this.saccade.next = 1.2 + Math.random() * 2.8;
      this.saccade.x = (Math.random() - 0.5) * 0.16;
      this.saccade.y = (Math.random() - 0.5) * 0.1;
    }
    const idle = this.calm ? 0 : 1;
    target.gx = clamp(target.gx + this.look.x * 0.85 + this.saccade.x * idle, -1, 1);
    target.gy = clamp(target.gy + this.look.y * 0.75 + this.saccade.y * idle, -1, 1);
    target.yaw += target.gx * 0.3 + Math.sin(t * 0.43) * 0.035 * idle;
    target.pitch += -target.gy * 0.16 + Math.sin(t * 0.61 + 1) * 0.018 * idle + (m ? Math.sin(t * 7.3) * 0.012 * m.open : 0);
    target.roll += Math.sin(t * 0.37 + 2) * 0.02 * idle;
    if (this.nodT >= 0) {
      this.nodT += dt;
      target.pitch += Math.sin(this.nodT * 9) * 0.13 * Math.exp(-this.nodT * 2.4);
      if (this.nodT > 1.6) this.nodT = -1;
    }

    const p = this.pose;
    const k = (rate: number) => (dt <= 0 ? 1 : 1 - Math.exp(-dt * rate));
    const fast = k(26);
    const mid = k(11);
    const slow = k(6);
    p.open = lerp(p.open, target.open, fast);
    p.wide = lerp(p.wide, target.wide, fast);
    p.smile = lerp(p.smile, target.smile, mid);
    p.browL = lerp(p.browL, target.browL, mid);
    p.browR = lerp(p.browR, target.browR, mid);
    p.browTilt = lerp(p.browTilt, target.browTilt, mid);
    p.lid = lerp(p.lid, target.lid, mid);
    p.squint = lerp(p.squint, target.squint, mid);
    p.gx = lerp(p.gx, target.gx, k(16));
    p.gy = lerp(p.gy, target.gy, k(16));
    p.yaw = lerp(p.yaw, target.yaw, slow);
    p.pitch = lerp(p.pitch, target.pitch, slow);
    p.roll = lerp(p.roll, target.roll, slow);

    /* Clignement */
    this.blink.next -= dt;
    if (this.blink.next <= 0 && this.blink.t <= 0) {
      this.blink.t = 0.0001;
      this.blink.double = Math.random() < 0.18;
    }
    let shut = 0;
    if (this.blink.t > 0) {
      this.blink.t += dt;
      const d = 0.17;
      const x = this.blink.t / d;
      shut = x < 0.4 ? x / 0.4 : Math.max(0, 1 - (x - 0.4) / 0.6);
      if (x >= 1) {
        this.blink.t = 0;
        this.blink.next = this.blink.double ? 0.12 : 2.4 + Math.random() * 3.6;
        this.blink.double = false;
      }
    }

    const openness = clamp(p.lid) * (1 - shut);
    const upAngle = lerp(0.98, -0.62, openness) + p.gy * 0.16 * (1 - shut);
    const lowAngle = lerp(-0.9, -0.25, clamp(p.squint)) + shut * 0.2;
    for (let i = 0; i < 2; i++) {
      this.eyes[i].rotation.set(-p.gy * 0.34, p.gx * 0.42, 0);
      this.lidsUp[i].rotation.x = upAngle;
      this.lidsLow[i].rotation.x = -lowAngle;
      const s = i === 0 ? -1 : 1;
      const raise = i === 0 ? p.browL : p.browR;
      const b = this.brows[i];
      const home = this.browHome[i];
      b.position.set(home.x, home.y + raise * 0.085 - p.browTilt * 0.03 - shut * 0.01, home.z + raise * 0.01);
      b.rotation.z = s * (p.browTilt * 0.36 - raise * 0.07);
    }

    this.updateMouth();
    this.updateJaw();

    this.pivot.rotation.set(p.pitch, p.yaw, p.roll);
    const breath = Math.sin(t * 1.25) * idle;
    this.root.position.y = breath * 0.012;
    this.torso.scale.set(1 + breath * 0.004, 1 + breath * 0.006, 1 + breath * 0.01);
    this.torso.rotation.y = p.yaw * 0.18;

    this.renderer.render(this.scene, this.camera);
  }

  dispose() {
    this.stop();
    for (const d of this.disposables) d.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
  }
}
