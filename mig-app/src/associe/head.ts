import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

/* L'associé : un buste de mannequin en laque bleu nuit, traversé d'un reflet irisé, construit en code
   (aucun modèle à télécharger). Tout est piloté par une « pose » lissée : bouche, port de tête, reflet. */

export type Emotion = 'neutre' | 'content' | 'reflechit' | 'ecoute' | 'surpris' | 'serieux';
export type Mouth = { open: number; wide: number };

type Pose = {
  smile: number;
  open: number;
  wide: number;
  gx: number;
  gy: number;
  roll: number;
  pitch: number;
  yaw: number;
  /** Intensité du reflet irisé qui traverse le visage. */
  glow: number;
  /** Décalage du reflet (négatif : vers la tempe). */
  shift: number;
  /** Largeur du reflet. */
  band: number;
};

const REST: Pose = { smile: 0.15, open: 0, wide: 0, gx: 0, gy: 0, roll: 0, pitch: 0, yaw: 0, glow: 1, shift: 0, band: 1 };

/* Le personnage n'a ni yeux ni sourcils : l'humeur passe par le port de tête et par le reflet irisé. */
const PRESETS: Record<Emotion, Partial<Pose>> = {
  neutre: {},
  content: { smile: 0.95, pitch: -0.05, glow: 1.3, shift: 0.05, band: 1.15 },
  reflechit: { smile: 0, wide: -0.35, gx: 0.5, gy: 0.4, roll: 0.1, glow: 0.8, shift: -0.17, band: 0.85 },
  ecoute: { smile: 0.2, pitch: 0.08, roll: -0.06, glow: 1.15 },
  surpris: { smile: 0, open: 0.3, wide: -0.5, pitch: -0.07, glow: 1.5, band: 1.35 },
  serieux: { smile: -0.35, pitch: 0.06, glow: 0.5, shift: -0.05, band: 0.7 },
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const bump = (d: number, r: number) => Math.exp(-(d * d) / (r * r));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* Forme de la tête : on part d'une direction sur la sphère et on sculpte un visage de mannequin
   (arcade, orbites lisses, nez, lèvres, menton). Tout est dans la même peau laquée, sans pièce rapportée. */
function skull(x: number, y: number, z: number, out: THREE.Vector3) {
  let px = x * 0.8;
  let py = y * 1.13;
  let pz = z * (z > 0 ? 0.93 : 1.06);
  const ax = Math.abs(x);
  px *= 1 + 0.05 * sm(0, 0.6, y) * sm(0.3, -0.5, z);
  /* Bas du visage : ovale qui se resserre, mâchoire nette, menton en avant */
  const jaw = Math.exp(-((y + 0.55) * (y + 0.55)) / 0.08);
  px *= 1 + 0.08 * jaw + 0.25 * sm(-0.6, -0.95, y);
  const chin = sm(-0.5, -0.93, y);
  py -= 0.07 * chin * sm(-0.3, 0.5, z);
  py += 0.06 * sm(-0.8, -1, y);
  pz += 0.12 * chin * sm(-0.1, 0.5, z);
  if (z > 0.2) {
    const F = sm(0.2, 0.75, z);
    let d = 0;
    /* Arcade sourcilière et orbites */
    d += 0.028 * bump(y - 0.33, 0.13) * sm(0.75, 0.35, ax);
    d -= 0.05 * Math.exp(-((ax - 0.31) * (ax - 0.31)) / 0.05 - ((y - 0.13) * (y - 0.13)) / 0.022);
    /* Pommettes */
    d += 0.03 * Math.exp(-((ax - 0.52) * (ax - 0.52)) / 0.04 - ((y + 0.06) * (y + 0.06)) / 0.03);
    /* Nez : une arête qui avance de la racine à la pointe, puis les ailes */
    const ridge = (0.03 + 0.135 * sm(0.3, -0.19, y)) * sm(0.48, 0.2, y) * (1 - sm(-0.19, -0.3, y));
    d += ridge * bump(x, 0.085 + 0.035 * sm(0.2, -0.19, y));
    d += 0.035 * bump(ax - 0.11, 0.06) * bump(y + 0.22, 0.055);
    /* Bouche : museau léger, lèvre du haut, lèvre du bas, creux sous la lèvre */
    d += 0.035 * bump(y + 0.5, 0.17) * bump(x, 0.36);
    d += 0.04 * bump(y + 0.445, 0.042) * sm(0.29, 0.1, ax);
    d += 0.046 * bump(y + 0.56, 0.047) * sm(0.26, 0.08, ax);
    d -= 0.024 * bump(y + 0.655, 0.045) * bump(x, 0.2);
    pz += d * F;
  }
  return out.set(px, py, pz);
}

function surf(x: number, y: number, z: number, lift = 0) {
  const l = Math.hypot(x, y, z);
  const v = skull(x / l, y / l, z / l, new THREE.Vector3());
  return v.addScaledVector(new THREE.Vector3(x / l, y / l, z / l), lift);
}

/* Recolle les normales le long de la couture d'une nappe fermée (w colonnes, h rangées). */
function fixSeam(geo: THREE.BufferGeometry, w: number, h: number) {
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

type Holo = {
  uTime: { value: number };
  uGlow: { value: number };
  uShift: { value: number };
  uWidth: { value: number };
  uBand: { value: number };
  uRim: { value: number };
};

/* Ajoute à la laque deux lumières peintes : un liseré bleu sur les bords (comme un fond clair qui s'y reflète)
   et, sur le visage, le reflet irisé rose, orange, blanc, cyan, bleu. */
function holo(mat: THREE.MeshPhysicalMaterial, u: Holo) {
  mat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj;\nuniform float uTime;\nuniform float uGlow;\nuniform float uShift;\nuniform float uWidth;\nuniform float uBand;\nuniform float uRim;')
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        {
          float hFr = pow(1.0 - clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0), 3.4);
          totalEmissiveRadiance += vec3(0.14, 0.24, 1.0) * hFr * uRim * 0.8;
          float hy = vObj.y;
          float hc = -0.3 - 0.3 * hy + 0.07 * sin(hy * 4.3 + uTime * 0.7) + 0.03 * sin(hy * 11.0 - uTime * 1.1) + uShift;
          float hw = uWidth * (0.35 + 0.95 * exp(-pow((hy - 0.05) / 0.42, 2.0)));
          float ht = (vObj.x - hc) / hw;
          float hm = smoothstep(-1.7, -0.9, ht) * (1.0 - smoothstep(0.6, 2.2, ht));
          hm *= smoothstep(0.05, 0.5, vObj.z) * smoothstep(-0.95, -0.35, hy) * (1.0 - smoothstep(0.35, 0.8, hy));
          vec3 hcol = mix(vec3(1.0, 0.1, 0.55), vec3(1.0, 0.45, 0.12), smoothstep(-1.3, -0.75, ht));
          hcol = mix(hcol, vec3(1.2, 1.12, 1.1), smoothstep(-0.7, -0.2, ht));
          hcol = mix(hcol, vec3(0.1, 0.8, 1.0), smoothstep(-0.1, 0.45, ht));
          hcol = mix(hcol, vec3(0.08, 0.16, 1.0), smoothstep(0.5, 1.5, ht));
          totalEmissiveRadiance += hcol * hm * uGlow * uBand;
        }`,
      );
  };
}

function glowTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(64, 64, 2, 64, 64, 64);
  r.addColorStop(0, 'rgba(210,245,255,1)');
  r.addColorStop(0.25, 'rgba(90,200,255,.55)');
  r.addColorStop(0.6, 'rgba(255,70,160,.16)');
  r.addColorStop(1, 'rgba(255,70,160,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

const HW = 144;
const HH = 120;
const MOUTH_N = 36;
const JAW = 0.15;

export class AssocieHead {
  readonly renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera = new THREE.PerspectiveCamera(28, 1, 0.1, 50);
  private root = new THREE.Group();
  private pivot = new THREE.Group();
  private torso = new THREE.Group();
  private head!: THREE.Mesh;

  private headGeo!: THREE.BufferGeometry;
  private headBase!: Float32Array;
  private jawW!: Float32Array;
  private cornerW!: Float32Array;
  private lastOpen = -1;
  private lastSmile = -9;

  private inGeo!: THREE.BufferGeometry;
  private inside!: THREE.Mesh;
  private halo!: THREE.Mesh;
  private face: Holo = { uTime: { value: 0 }, uGlow: { value: 1 }, uShift: { value: 0 }, uWidth: { value: 0.2 }, uBand: { value: 1 }, uRim: { value: 1 } };
  private body: Holo = { uTime: { value: 0 }, uGlow: { value: 0 }, uShift: { value: 0 }, uWidth: { value: 0.16 }, uBand: { value: 0 }, uRim: { value: 1.5 } };

  private pose: Pose = { ...REST };
  private emotion: Emotion = 'neutre';
  private look = { x: 0, y: 0 };
  private saccade = { x: 0, y: 0, next: 1 };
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
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.setClearColor(0x000000, 0);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = pmrem.fromScene(new RoomEnvironment(), 0.02).texture;
    this.scene.environment = env;
    this.scene.environmentIntensity = 0.5;
    pmrem.dispose();
    this.disposables.push(env);

    this.lights();
    this.scene.add(this.root);
    this.root.add(this.torso, this.pivot);
    this.pivot.position.set(0, -0.82, -0.12);
    this.buildTorso();
    this.buildHead();
    this.buildMouth();

    if (this.compact) {
      this.camera.position.set(0, 0.05, 7);
      this.camera.lookAt(0, 0.05, 0);
      this.camera.fov = 24;
    } else {
      this.camera.position.set(0, -0.2, 8);
      this.camera.lookAt(0, -0.5, 0);
    }
    this.frame(0.016);
  }

  private keep<T extends { dispose: () => void }>(x: T) {
    this.disposables.push(x);
    return x;
  }

  private lights() {
    const key = new THREE.DirectionalLight(0xf2f0ff, 2.2);
    key.position.set(-2.4, 2.8, 4.4);
    const fill = new THREE.DirectionalLight(0x5f7cff, 0.6);
    fill.position.set(3.2, 0.2, 3);
    const rim = new THREE.DirectionalLight(0x4f6dff, 5);
    rim.position.set(3, 1.4, -2.8);
    const rim2 = new THREE.DirectionalLight(0xff9a66, 3.2);
    rim2.position.set(-3.2, 2, -2.6);
    const amb = new THREE.HemisphereLight(0xd8dcff, 0x0a0a18, 0.18);
    this.scene.add(key, fill, rim, rim2, amb);
  }

  /* Laque bleu nuit, très brillante : c'est toute la matière du personnage. */
  private lacquer(u: Holo) {
    const m = this.keep(new THREE.MeshPhysicalMaterial({ color: 0x03061c, roughness: 0.13, metalness: 0.1, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1 }));
    holo(m, u);
    return m;
  }

  private buildHead() {
    const geo = this.keep(new THREE.SphereGeometry(1, HW, HH));
    const pos = geo.attributes.position as THREE.BufferAttribute;
    const n = pos.count;
    this.jawW = new Float32Array(n);
    this.cornerW = new Float32Array(n);
    const v = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      skull(x, y, z, v);
      pos.setXYZ(i, v.x, v.y, v.z);
      /* La mâchoire : au centre, la coupure se fait net entre les deux lèvres ; sur les côtés, elle s'étire. */
      this.jawW[i] = sm(-0.2, 0.5, z) * lerp(sm(-0.33, -0.83, y), sm(-0.48, -0.54, y), bump(x, 0.28));
      this.cornerW[i] = z > 0 ? Math.exp(-((Math.abs(x) - 0.26) ** 2 + (y + 0.5) ** 2) / 0.02) : 0;
    }
    geo.computeVertexNormals();
    fixSeam(geo, HW, HH);
    this.headGeo = geo;
    this.headBase = (pos.array as Float32Array).slice();
    const mat = this.lacquer(this.face);
    const head = new THREE.Mesh(geo, mat);
    head.position.set(0, 0.82, 0.12);
    this.pivot.add(head);
    this.head = head;

    /* Oreilles : un pavillon simple et son ourlet */
    const earGeo = this.keep(new THREE.SphereGeometry(1, 28, 20));
    const rimGeo = this.keep(new THREE.TorusGeometry(0.15, 0.03, 10, 28, Math.PI * 1.35));
    const earMat = this.lacquer(this.body);
    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(earGeo, earMat);
      ear.position.set(s * 0.79, 0.0, -0.08);
      ear.scale.set(0.06, 0.21, 0.13);
      ear.rotation.set(0, s * -0.4, s * -0.1);
      const fold = new THREE.Mesh(rimGeo, earMat);
      fold.position.set(s * 0.815, 0.02, -0.09);
      fold.rotation.set(0, s * (Math.PI / 2 - 0.4), 0.35);
      fold.scale.set(0.8, 1.15, 1);
      head.add(ear, fold);
    }
  }

  /* La bouche : les lèvres sont sculptées dans la tête ; quand il parle, la mâchoire descend
     et une lumière irisée apparaît dans l'ouverture. */
  private buildMouth() {
    const g = new THREE.Group();
    g.position.copy(surf(0, -0.502, 0.865, 0.012));
    g.rotation.x = 0.16;
    this.head.add(g);

    const count = MOUTH_N * 2 + 1;
    const inPos = new Float32Array(count * 3);
    const inCol = new Float32Array(count * 4);
    const inIdx: number[] = [];
    for (let i = 0; i < MOUTH_N; i++) {
      const k = (i + 1) % MOUTH_N;
      inIdx.push(MOUTH_N * 2, i, k, i, MOUTH_N + i, k, k, MOUTH_N + i, MOUTH_N + k);
      const u = (Math.cos((i / MOUTH_N) * Math.PI * 2) + 1) / 2;
      /* Du rose au coin gauche au bleu au coin droit, comme le reflet du visage */
      const c = [lerp(1, 0.1, u), lerp(0.12, 0.3, u), lerp(0.5, 1, u)];
      inCol.set([lerp(c[0], 0.75, 0.45), lerp(c[1], 0.98, 0.45), lerp(c[2], 1, 0.45), 1], i * 4);
      inCol.set([...c, 0], (MOUTH_N + i) * 4);
    }
    inCol.set([0.8, 0.98, 1, 1], MOUTH_N * 8);
    this.inGeo = this.keep(new THREE.BufferGeometry());
    this.inGeo.setAttribute('position', new THREE.BufferAttribute(inPos, 3));
    this.inGeo.setAttribute('color', new THREE.BufferAttribute(inCol, 4));
    this.inGeo.setIndex(inIdx);
    /* Peinte par-dessus le menton : l'ouverture est dessinée, pas creusée. */
    this.inside = new THREE.Mesh(this.inGeo, this.keep(new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, toneMapped: false })));
    this.inside.renderOrder = 5;
    this.inside.frustumCulled = false;

    const tex = this.keep(glowTexture());
    this.halo = new THREE.Mesh(this.keep(new THREE.PlaneGeometry(1, 1)), this.keep(new THREE.MeshBasicMaterial({ map: tex, transparent: true, blending: THREE.AdditiveBlending, depthTest: false, depthWrite: false, toneMapped: false, opacity: 0 })));
    this.halo.renderOrder = 4;
    g.add(this.halo, this.inside);
    this.updateMouth();
  }

  private updateMouth() {
    const { open, wide, smile } = this.pose;
    const o = clamp(open);
    const w = 0.2 * (wide >= 0 ? 1 + 0.2 * wide : 1 + 0.5 * wide) * (1 + 0.1 * Math.max(0, smile) * (1 - o));
    const hu = 0.002 + o * 0.022;
    const hl = 0.002 + o * (JAW * 0.94);
    const lift = smile * 0.04;
    const inn = this.inGeo.attributes.position as THREE.BufferAttribute;
    let cy = 0;
    for (let i = 0; i < MOUTH_N; i++) {
      const a = (i / MOUTH_N) * Math.PI * 2;
      const u = Math.cos(a);
      const s = Math.sin(a);
      const x = w * u;
      const y = lift * u * u + (s > 0 ? s * hu : s * hl);
      inn.setXYZ(i, x * 0.8, y * 0.72, -0.55 * x * x);
      inn.setXYZ(MOUTH_N + i, x * 1.12, y + Math.sign(s) * 0.014, -0.55 * x * x);
      cy += y;
    }
    inn.setXYZ(MOUTH_N * 2, 0, cy / MOUTH_N, 0);
    inn.needsUpdate = true;
    const seen = sm(0.02, 0.1, o);
    this.inside.visible = seen > 0;
    (this.inside.material as THREE.MeshBasicMaterial).opacity = seen;
    (this.halo.material as THREE.MeshBasicMaterial).opacity = 0.75 * sm(0.03, 0.45, o);
    this.halo.position.set(0, cy / MOUTH_N, 0.01);
    this.halo.scale.set(w * 4.2, 0.26 + o * 0.5, 1);
  }

  /* Mâchoire et coins de la bouche : on déplace les points du bas du visage, puis on recalcule les reflets. */
  private updateFace() {
    const o = clamp(this.pose.open);
    const s = this.pose.smile;
    if (Math.abs(o - this.lastOpen) < 0.004 && Math.abs(s - this.lastSmile) < 0.012) return;
    this.lastOpen = o;
    this.lastSmile = s;
    const pos = this.headGeo.attributes.position as THREE.BufferAttribute;
    const arr = pos.array as Float32Array;
    const base = this.headBase;
    const jw = this.jawW;
    const cw = this.cornerW;
    for (let i = 0; i < jw.length; i++) {
      if (jw[i] === 0 && cw[i] < 0.002) continue;
      arr[i * 3 + 1] = base[i * 3 + 1] - o * JAW * jw[i] + s * 0.035 * cw[i];
      arr[i * 3 + 2] = base[i * 3 + 2] - o * 0.03 * jw[i] - s * 0.012 * cw[i];
    }
    pos.needsUpdate = true;
    this.headGeo.computeVertexNormals();
    fixSeam(this.headGeo, HW, HH);
  }

  /* Cou long et épaules nues, d'une seule nappe : des anneaux qui s'élargissent du cou aux épaules. */
  private buildTorso() {
    const U = 96;
    const V = 72;
    const top = -0.7;
    const bottom = -4.1;
    const p: number[] = [];
    const idx: number[] = [];
    for (let j = 0; j <= V; j++) {
      const y = lerp(top, bottom, j / V);
      const s = clamp((-1.5 - y) / 1.0);
      const f = Math.pow(s * s * (3 - 2 * s), 1.25);
      const neck = 0.36 + 0.05 * clamp((top - y) / 1.0);
      const rx = lerp(neck, 1.76, f) * (1 - 0.06 * sm(-2.8, -3.8, y));
      const rz = lerp(neck * 1.04, 0.8, f);
      const n = lerp(2, 2.7, f);
      const cz = -0.14 - 0.05 * f;
      for (let i = 0; i <= U; i++) {
        const a = (i / U) * Math.PI * 2;
        const c = Math.cos(a);
        const sn = Math.sin(a);
        const x = rx * Math.sign(c) * Math.pow(Math.abs(c), 2 / n);
        let z = rz * Math.sign(sn) * Math.pow(Math.abs(sn), 2 / n);
        if (sn > 0) {
          const ax = Math.abs(x);
          const front = sm(0, 0.5, sn);
          /* Clavicules, creux à la base du cou, pectoraux et leur sillon */
          z += 0.04 * bump(y + 2.14 + 0.07 * ax, 0.075) * sm(0.14, 0.32, ax) * sm(1.4, 1.0, ax) * front;
          z -= 0.05 * bump(x, 0.17) * bump(y + 2.08, 0.13) * front;
          z += 0.1 * bump(ax - 0.62, 0.5) * bump(y + 3.05, 0.5) * front;
          z -= 0.035 * bump(x, 0.1) * sm(-2.35, -2.9, y) * front;
        }
        p.push(x, y, cz + z);
      }
    }
    for (let j = 0; j < V; j++) {
      for (let i = 0; i < U; i++) {
        const a = j * (U + 1) + i;
        const b = a + U + 1;
        idx.push(a, a + 1, b, a + 1, b + 1, b);
      }
    }
    const geo = this.keep(new THREE.BufferGeometry());
    geo.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    geo.setIndex(idx);
    geo.computeVertexNormals();
    fixSeam(geo, U, V);
    this.torso.add(new THREE.Mesh(geo, this.lacquer(this.body)));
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
      /* La voix fait vibrer le reflet. */
      target.glow += 0.9 * m.open;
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
    p.glow = lerp(p.glow, target.glow, mid);
    p.shift = lerp(p.shift, target.shift, slow);
    p.band = lerp(p.band, target.band, slow);
    p.gx = lerp(p.gx, target.gx, k(16));
    p.gy = lerp(p.gy, target.gy, k(16));
    p.yaw = lerp(p.yaw, target.yaw, slow);
    p.pitch = lerp(p.pitch, target.pitch, slow);
    p.roll = lerp(p.roll, target.roll, slow);

    this.updateMouth();
    this.updateFace();

    const drift = Math.sin(t * 0.4) * 0.035 * idle;
    for (const u of [this.face, this.body]) u.uTime.value = t;
    this.face.uGlow.value = p.glow;
    this.face.uShift.value = p.shift + drift;
    this.face.uWidth.value = 0.2 * p.band;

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
