/* L'associé : le personnage tel qu'il est, image par image (un buste de laque bleu nuit qui tourne la tête).
   Les images détourées sont dans public/associe ; on choisit celle qui correspond au regard voulu
   et on la dessine sur un canevas, avec un peu de vie : respiration, hochement, éclat quand il parle. */

export type Emotion = 'neutre' | 'content' | 'reflechit' | 'ecoute' | 'surpris' | 'serieux';
export type Mouth = { open: number; wide: number };

/** Nombre d'images, de la tête tournée à gauche (0) à la tête tournée à droite. */
const COUNT = 33;
/** Image où il regarde droit devant. */
const FRONT = 20;
const FW = 624;
const FH = 612;
/** Centre et hauteur de la tête dans une image, pour la bulle. */
const HEAD = { x: 348, y: 150, h: 270 };

type Pose = {
  /** -1 : tourné à gauche, 0 : de face, 1 : tourné à droite. */
  yaw: number;
  roll: number;
  /** Décalage vertical, en part de la hauteur (négatif : il se redresse). */
  lift: number;
  zoom: number;
  /** Éclat ajouté aux reflets. */
  glow: number;
  /** Assombrissement. */
  dim: number;
};

const REST: Pose = { yaw: 0, roll: 0, lift: 0, zoom: 1, glow: 0, dim: 0 };

/* Le personnage n'a pas de visage mobile : l'humeur passe par le port de tête et par l'éclat des reflets. */
const PRESETS: Record<Emotion, Partial<Pose>> = {
  neutre: {},
  content: { glow: 0.3, lift: -0.012, zoom: 1.015 },
  reflechit: { yaw: 0.5, roll: 0.02 },
  ecoute: { yaw: -0.14, roll: -0.018, glow: 0.08 },
  surpris: { glow: 0.5, lift: -0.016, zoom: 1.03 },
  serieux: { lift: 0.008, dim: 0.22 },
};

const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;

/* Les images sont chargées une seule fois pour toute l'app, en commençant par la vue de face. */
let images: HTMLImageElement[] | null = null;
let loading: Promise<void> | null = null;

function load() {
  if (loading) return loading;
  const list: HTMLImageElement[] = [];
  const waits: Promise<void>[] = [];
  const order = Array.from({ length: COUNT }, (_, i) => i).sort((a, b) => Math.abs(a - FRONT) - Math.abs(b - FRONT));
  for (const i of order) {
    const im = new Image();
    im.decoding = 'async';
    waits.push(
      new Promise<void>((done) => {
        im.onload = () => done();
        im.onerror = () => done();
      }),
    );
    im.src = `${import.meta.env.BASE_URL}associe/${String(i).padStart(2, '0')}.webp`;
    list[i] = im;
  }
  images = list;
  loading = Promise.all(waits).then(() => undefined);
  return loading;
}

const usable = (im: HTMLImageElement | undefined) => !!im && im.complete && im.naturalWidth > 0;

/** L'image chargée la plus proche de celle voulue. */
function nearest(i: number) {
  if (!images) return null;
  for (let d = 0; d < COUNT; d++) {
    if (usable(images[i - d])) return images[i - d];
    if (usable(images[i + d])) return images[i + d];
  }
  return null;
}

export class AssocieHead {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private pose: Pose = { ...REST };
  private emotion: Emotion = 'neutre';
  private look = { x: 0, y: 0 };
  private nodT = -1;
  private time = 0;
  private raf = 0;
  private last = 0;
  private compact: boolean;
  private calm: boolean;
  private gone = false;

  /** Renvoie la forme de bouche voulue pendant qu'il parle, sinon null. */
  mouthSource: (() => Mouth | null) | null = null;

  /** Se termine quand toutes les images du personnage sont chargées. */
  static preload() {
    return load();
  }

  constructor(canvas: HTMLCanvasElement, opts: { compact?: boolean; calm?: boolean } = {}) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.compact = !!opts.compact;
    this.calm = !!opts.calm;
    const redraw = () => {
      if (!this.gone) this.frame(0);
    };
    void load().then(redraw);
    images?.[FRONT]?.addEventListener('load', redraw, { once: true });
    this.frame(0);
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
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    this.canvas.width = Math.max(1, Math.round(w * dpr));
    this.canvas.height = Math.max(1, Math.round(h * dpr));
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
    const idle = this.calm ? 0 : 1;
    const target: Pose = { ...REST, ...PRESETS[this.emotion] };
    const m = this.mouthSource?.() ?? null;

    /* Il suit le doigt, et bouge un peu tout seul. */
    target.yaw += this.look.x * 0.6 + Math.sin(t * 0.43) * 0.07 * idle;
    target.lift += -this.look.y * 0.008;
    target.roll += Math.sin(t * 0.37 + 2) * 0.006 * idle;
    if (m) {
      /* La voix fait vibrer les reflets et donne un léger balancement. */
      target.glow += 0.6 * m.open;
      target.yaw += Math.sin(t * 2.1) * 0.05 * idle;
      target.lift += Math.sin(t * 7.3) * 0.003 * m.open;
    }
    if (this.nodT >= 0) {
      this.nodT += dt;
      target.lift += Math.sin(this.nodT * 9) * 0.02 * Math.exp(-this.nodT * 2.4);
      if (this.nodT > 1.6) this.nodT = -1;
    }

    const p = this.pose;
    const k = (rate: number) => (dt <= 0 ? 1 : 1 - Math.exp(-dt * rate));
    p.yaw = lerp(p.yaw, clamp(target.yaw, -1, 1), k(5));
    p.roll = lerp(p.roll, target.roll, k(6));
    p.lift = lerp(p.lift, target.lift, k(9));
    p.zoom = lerp(p.zoom, target.zoom, k(6));
    p.glow = lerp(p.glow, target.glow, k(20));
    p.dim = lerp(p.dim, target.dim, k(6));

    const { ctx, canvas } = this;
    const W = canvas.width;
    const H = canvas.height;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, H);

    const f = clamp(FRONT + (p.yaw < 0 ? p.yaw * FRONT : p.yaw * (COUNT - 1 - FRONT)), 0, COUNT - 1);
    const i0 = Math.floor(f);
    const frac = f - i0;
    const a = nearest(i0);
    if (!a) return;
    const b = frac > 0.02 ? nearest(Math.min(COUNT - 1, i0 + 1)) : null;

    const breath = Math.sin(t * 1.25) * idle;
    if (this.compact) {
      /* Bulle : la tête seule, centrée. */
      const s = ((H * 0.8) / HEAD.h) * p.zoom;
      ctx.translate(W / 2, H / 2 + p.lift * H);
      ctx.rotate(p.roll);
      ctx.scale(s, s);
      ctx.translate(-HEAD.x, -HEAD.y);
    } else {
      /* Buste : posé sur le bas du cadre, les épaules coupées par le bord. */
      const s = Math.min((H * 0.97) / FH, W / (FW * 0.86)) * p.zoom * (1 + breath * 0.004);
      ctx.translate(W / 2, H + p.lift * FH * s);
      ctx.rotate(p.roll);
      ctx.scale(s, s);
      ctx.translate(-FW / 2, -FH);
    }

    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    ctx.drawImage(a, 0, 0);
    if (b && b !== a) {
      ctx.globalAlpha = frac;
      ctx.drawImage(b, 0, 0);
    }
    if (p.dim > 0.01) {
      ctx.globalCompositeOperation = 'source-atop';
      ctx.globalAlpha = clamp(p.dim);
      ctx.fillStyle = '#000';
      ctx.fillRect(0, 0, FW, FH);
    }
    if (p.glow > 0.01) {
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = clamp(p.glow);
      ctx.drawImage(b && frac > 0.5 ? b : a, 0, 0);
    }
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
  }

  dispose() {
    this.gone = true;
    this.stop();
  }
}
