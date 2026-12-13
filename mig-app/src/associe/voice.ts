import type { Mouth } from './head';

/* La voix de l'associé.
   1) ElevenLabs par le serveur de l'app (/api/tts) : le son arrive avec l'heure de chaque lettre, la bouche suit.
   2) Sinon la voix de l'iPhone : pas d'heures précises, la bouche suit une estimation du débit. */

const VOWELS: Record<string, Mouth> = {
  a: { open: 0.85, wide: 0.15 },
  à: { open: 0.85, wide: 0.15 },
  â: { open: 0.9, wide: 0.05 },
  e: { open: 0.42, wide: 0.35 },
  é: { open: 0.4, wide: 0.7 },
  è: { open: 0.55, wide: 0.5 },
  ê: { open: 0.55, wide: 0.5 },
  ë: { open: 0.45, wide: 0.4 },
  i: { open: 0.22, wide: 0.95 },
  î: { open: 0.22, wide: 0.95 },
  ï: { open: 0.22, wide: 0.95 },
  y: { open: 0.22, wide: 0.9 },
  o: { open: 0.6, wide: -0.75 },
  ô: { open: 0.55, wide: -0.85 },
  u: { open: 0.25, wide: -0.95 },
  ù: { open: 0.25, wide: -0.95 },
  û: { open: 0.25, wide: -0.95 },
  œ: { open: 0.45, wide: -0.5 },
};
const CLOSED: Mouth = { open: 0, wide: 0 };

export function viseme(ch: string): Mouth {
  const c = ch.toLowerCase();
  if (VOWELS[c]) return VOWELS[c];
  if ('mbp'.includes(c)) return { open: 0, wide: 0.05 };
  if ('fv'.includes(c)) return { open: 0.1, wide: 0.25 };
  if ('szjx'.includes(c) || c === 'ç') return { open: 0.14, wide: 0.5 };
  if ('ldtn'.includes(c)) return { open: 0.3, wide: 0.2 };
  if ('rkgqc'.includes(c)) return { open: 0.32, wide: 0 };
  if ('wh'.includes(c)) return { open: 0.25, wide: -0.6 };
  if (/[0-9]/.test(c)) return { open: 0.5, wide: 0.1 };
  return CLOSED;
}

type Timeline = { chars: string[]; starts: number[]; ends: number[] };

function estimate(text: string, perSec = 14.5): Timeline {
  const chars = [...text];
  const starts: number[] = [];
  const ends: number[] = [];
  let t = 0.12;
  for (const c of chars) {
    const d = /[.!?…]/.test(c) ? 0.42 : /[,;:—–]/.test(c) ? 0.24 : c === ' ' ? 0.03 : 1 / perSec;
    starts.push(t);
    t += d;
    ends.push(t);
  }
  return { chars, starts, ends };
}

export type VoiceMode = 'elevenlabs' | 'iphone' | 'muet';

export class Voice {
  mode: VoiceMode = 'iphone';
  speaking = false;
  private ctx: AudioContext | null = null;
  private analyser: AnalyserNode | null = null;
  private buf: Uint8Array<ArrayBuffer> | null = null;
  private src: AudioBufferSourceNode | null = null;
  private tl: Timeline | null = null;
  private clock: (() => number) | null = null;
  private cursor = 0;
  private cancel: (() => void) | null = null;
  private serverOk: boolean | null = null;
  private code: () => string;

  constructor(code: () => string) {
    this.code = code;
  }

  /** À appeler dans un geste (toucher) : l'iPhone ne laisse parler une page qu'après un toucher. */
  unlock() {
    try {
      const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AC && !this.ctx) {
        this.ctx = new AC();
        this.analyser = this.ctx.createAnalyser();
        this.analyser.fftSize = 512;
        this.buf = new Uint8Array(new ArrayBuffer(this.analyser.fftSize));
        this.analyser.connect(this.ctx.destination);
      }
      void this.ctx?.resume();
      if ('speechSynthesis' in window && !window.speechSynthesis.speaking) {
        const u = new SpeechSynthesisUtterance(' ');
        u.volume = 0;
        window.speechSynthesis.speak(u);
      }
    } catch {
      /* pas de son : on reste en texte */
    }
  }

  /** Forme de bouche à l'instant présent, ou null s'il ne parle pas. */
  mouth = (): Mouth | null => {
    if (!this.speaking || !this.tl || !this.clock) return null;
    const t = this.clock();
    const { chars, starts, ends } = this.tl;
    while (this.cursor < chars.length - 1 && ends[this.cursor] <= t) this.cursor++;
    while (this.cursor > 0 && starts[this.cursor] > t) this.cursor--;
    const i = this.cursor;
    if (t < starts[0] - 0.05 || t > ends[chars.length - 1] + 0.1) return CLOSED;
    let m = viseme(chars[i]);
    /* « ou », « au », « eau », « oi » : on arrondit */
    const pair = (chars[i] + (chars[i + 1] ?? '')).toLowerCase();
    if (pair === 'ou' || pair === 'au' || pair === 'eu') m = { open: 0.35, wide: -0.85 };
    let gain = 1;
    if (this.analyser && this.buf && this.src) {
      this.analyser.getByteTimeDomainData(this.buf);
      let sum = 0;
      for (let k = 0; k < this.buf.length; k++) {
        const v = (this.buf[k] - 128) / 128;
        sum += v * v;
      }
      const rms = Math.sqrt(sum / this.buf.length);
      gain = Math.min(1.15, 0.25 + rms * 7);
    }
    return { open: m.open * gain, wide: m.wide };
  };

  stop() {
    this.cancel?.();
    this.cancel = null;
    this.speaking = false;
    this.tl = null;
  }

  async speak(text: string): Promise<void> {
    this.stop();
    const clean = text.replace(/\s+/g, ' ').trim();
    if (!clean) return;
    if (this.serverOk !== false && this.ctx) {
      try {
        await this.viaServer(clean);
        return;
      } catch (e) {
        if (e instanceof Stopped) return;
        this.serverOk = false;
      }
    }
    await this.viaIphone(clean);
  }

  private async viaServer(text: string) {
    const res = await fetch('/api/tts', { method: 'POST', headers: { 'content-type': 'application/json', 'x-mig-code': this.code() }, body: JSON.stringify({ text }) });
    if (!res.ok) throw new Error('tts ' + res.status);
    const data = (await res.json()) as { audio: string; chars: string[]; starts: number[]; ends: number[] };
    const bin = atob(data.audio);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    const ctx = this.ctx!;
    const audio = await ctx.decodeAudioData(bytes.buffer);
    this.serverOk = true;
    this.mode = 'elevenlabs';
    await new Promise<void>((resolve, reject) => {
      const src = ctx.createBufferSource();
      src.buffer = audio;
      src.connect(this.analyser!);
      const t0 = ctx.currentTime + 0.03;
      this.tl = data.chars?.length ? { chars: data.chars, starts: data.starts, ends: data.ends } : estimate(text, text.length / Math.max(0.5, audio.duration));
      this.cursor = 0;
      this.clock = () => ctx.currentTime - t0;
      this.src = src;
      this.speaking = true;
      const done = () => {
        this.speaking = false;
        this.src = null;
        this.cancel = null;
        resolve();
      };
      src.onended = done;
      this.cancel = () => {
        src.onended = null;
        try {
          src.stop();
        } catch {
          /* déjà arrêté */
        }
        this.src = null;
        reject(new Stopped());
      };
      src.start(t0);
    });
  }

  private viaIphone(text: string) {
    return new Promise<void>((resolve) => {
      if (!('speechSynthesis' in window)) {
        this.mode = 'muet';
        this.mime(text).then(resolve);
        return;
      }
      this.mode = 'iphone';
      const synth = window.speechSynthesis;
      synth.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.lang = 'fr-FR';
      const voices = synth.getVoices().filter((v) => v.lang.toLowerCase().startsWith('fr'));
      const pick = voices.find((v) => /thomas|daniel|nicolas|henri|paul/i.test(v.name)) ?? voices.find((v) => v.lang === 'fr-FR') ?? voices[0];
      if (pick) u.voice = pick;
      u.rate = 1.02;
      u.pitch = 0.82;
      const tl = estimate(text, 14.5 * u.rate);
      let t0 = performance.now();
      let offset = 0;
      this.tl = tl;
      this.cursor = 0;
      this.clock = () => offset + (performance.now() - t0) / 1000;
      this.speaking = true;
      let ended = false;
      const done = () => {
        if (ended) return;
        ended = true;
        clearTimeout(guard);
        this.speaking = false;
        this.cancel = null;
        resolve();
      };
      /* Si l'iPhone ne dit rien (silencieux, voix absente), on ne reste pas bloqué. */
      const guard = setTimeout(done, (tl.ends[tl.ends.length - 1] + 3) * 1000);
      u.onstart = () => {
        t0 = performance.now();
      };
      u.onboundary = (e) => {
        if (typeof e.charIndex === 'number' && e.charIndex < tl.starts.length) {
          offset = tl.starts[e.charIndex];
          t0 = performance.now();
        }
      };
      u.onend = done;
      u.onerror = done;
      this.cancel = () => {
        synth.cancel();
        done();
      };
      synth.speak(u);
    });
  }

  /** Sans aucun son : la bouche bouge quand même le temps de lire la phrase. */
  private mime(text: string) {
    return new Promise<void>((resolve) => {
      const tl = estimate(text);
      const t0 = performance.now();
      this.tl = tl;
      this.cursor = 0;
      this.clock = () => (performance.now() - t0) / 1000;
      this.speaking = true;
      const id = setTimeout(() => {
        this.speaking = false;
        this.cancel = null;
        resolve();
      }, (tl.ends[tl.ends.length - 1] + 0.2) * 1000);
      this.cancel = () => {
        clearTimeout(id);
        resolve();
      };
    });
  }
}

class Stopped extends Error {}
