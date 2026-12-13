import { AnimatePresence, motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Brain, NOM, greeting, projectNote, type Brief, type BrainMode, type Context, type Phase } from '../associe/brain';
import { getCode } from '../associe/code';
import type { AssocieHead, Emotion } from '../associe/head';
import { Stage } from '../associe/Stage';
import { Voice } from '../associe/voice';
import { today } from '../lib/dates';
import { useDictation } from '../lib/speech';
import { EASE, cls } from '../ui/bits';
import { MicIcon, SlidersIcon } from '../ui/Icons';
import { useVault } from '../vault/store';
import { useProjects } from './useProjects';

type Status = 'idle' | 'listening' | 'thinking' | 'speaking';

const STATUS: Record<Status, string> = { idle: 'Prêt', listening: 'Je t’écoute', thinking: 'Je réfléchis', speaking: 'Je te réponds' };
const MODE: Record<BrainMode, string> = { claude: 'Claude', demo: 'Démo', code: 'Code refusé' };

export function Associe({ onSettings }: { onSettings: () => void }) {
  const v = useVault();
  const projects = useProjects();
  const head = useRef<AssocieHead | null>(null);
  const voice = useMemo(() => new Voice(getCode), []);
  const brain = useMemo(() => new Brain(getCode), []);

  const ctx = useMemo<Context>(() => {
    const d = today();
    const cur = v.weeks.find((w) => w.start && w.end && w.start <= d && d <= w.end);
    const open = (cur?.tasks ?? []).filter((t) => !t.done);
    const late = v.weeks.filter((w) => w.end && w.end < d).reduce((n, w) => n + w.tasks.filter((t) => !t.done).length, 0);
    return {
      date: d,
      projets: projects.all.map((p) => ({ nom: p.name, statut: p.statut, prochaine: p.next, pct: p.pct })),
      taches: [...open.filter((t) => t.prio), ...open.filter((t) => !t.prio)].map((t) => t.label).slice(0, 12),
      faites: (cur?.tasks ?? []).filter((t) => t.done).length,
      total: cur?.tasks.length ?? 0,
      retard: late,
    };
  }, [v.weeks, projects.all]);
  const ctxRef = useRef(ctx);
  ctxRef.current = ctx;

  const hello = useMemo(() => greeting(ctx), []); // eslint-disable-line react-hooks/exhaustive-deps
  const [status, setStatus] = useState<Status>('idle');
  const [said, setSaid] = useState(hello.say);
  const [mood, setMood] = useState<Emotion>(hello.emotion);
  const [heard, setHeard] = useState('');
  const [typed, setTyped] = useState('');
  const [phase, setPhase] = useState<Phase>('discussion');
  const [count, setCount] = useState<{ q: number; total: number } | null>(null);
  const [brief, setBrief] = useState<Brief | null>(null);
  const [created, setCreated] = useState<string | null>(null);
  const [mode, setMode] = useState<BrainMode | null>(null);
  const [unlocked, setUnlocked] = useState(false);
  const handsFree = useRef(false);
  const alive = useRef(true);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    brain.say(hello.say);
    alive.current = true;
    return () => {
      alive.current = false;
      voice.stop();
    };
  }, [brain, voice, hello.say]);

  const speak = useCallback(
    async (text: string) => {
      setStatus('speaking');
      await voice.speak(text);
      if (alive.current) setStatus((s) => (s === 'speaking' ? 'idle' : s));
    },
    [voice],
  );

  const dict = useDictation((text, final) => {
    setHeard(text);
    if (final && text.trim()) void send(text, true);
  });
  const dictRef = useRef(dict);
  dictRef.current = dict;

  const send = useCallback(
    async (text: string, byVoice = false) => {
      const t = text.trim();
      if (!t) return;
      voice.stop();
      handsFree.current = byVoice;
      setHeard(t);
      setTyped('');
      setStatus('thinking');
      setMood('reflechit');
      const r = await brain.send(t, ctxRef.current);
      if (!alive.current) return;
      setMode(brain.mode);
      setSaid(r.say);
      setMood(r.emotion);
      setPhase(r.phase === 'lance' ? 'discussion' : r.phase);
      setCount(r.phase === 'interview' && r.total > 0 ? { q: r.question, total: r.total } : null);
      setBrief(r.phase === 'brief' ? r.brief : null);
      head.current?.nod();
      if (r.phase === 'lance' && r.brief) {
        const ok = v.addProject(r.brief.nom, projectNote(r.brief, brain.interview));
        if (ok) setCreated(r.brief.nom);
        brain.interview = [];
      } else if (r.phase !== 'discussion') {
        setCreated(null);
      }
      await speak(r.say);
      if (alive.current && handsFree.current && r.phase !== 'lance' && dictRef.current.supported) dictRef.current.start();
    },
    [brain, voice, speak, v],
  );

  useEffect(() => {
    if (dict.listening) setStatus('listening');
    else setStatus((s) => (s === 'listening' ? 'idle' : s));
  }, [dict.listening]);

  const unlock = () => {
    if (unlocked) return;
    voice.unlock();
    setUnlocked(true);
  };

  const mic = () => {
    unlock();
    if (dict.listening) {
      handsFree.current = false;
      dict.stop();
      return;
    }
    voice.stop();
    setHeard('');
    if (dict.supported) dict.start();
    else input.current?.focus();
  };

  const listenBrief = () => {
    unlock();
    void speak(said);
  };

  const emotion: Emotion = status === 'listening' ? 'ecoute' : status === 'thinking' ? 'reflechit' : mood;

  return (
    <section className="associe fixed inset-x-0 top-0 bottom-[calc(57px+env(safe-area-inset-bottom))] z-10 overflow-hidden text-[#f6efe9]" aria-label={`${NOM}, ton associé`}>
      <div className="smoke" aria-hidden="true">
        <i />
        <i />
        <i />
      </div>

      <div className="relative mx-auto flex h-full max-w-[520px] flex-col px-4 pt-[max(env(safe-area-inset-top),14px)]">
        <header className="flex items-center justify-between">
          <div>
            <h1 className="m-0 font-display text-[26px] leading-[30px] font-light tracking-[-.01em]">{NOM}</h1>
            <p className="m-0 text-[13px] leading-[18px] text-white/60">Ton associé</p>
          </div>
          <div className="flex items-center gap-2">
            {mode && (
              <button type="button" onClick={onSettings} className="glass h-9 rounded-full px-3 text-[13px] font-medium text-white/80" aria-label={`Mode ${MODE[mode]} : ouvrir les réglages`}>
                {MODE[mode]}
              </button>
            )}
            <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={onSettings} aria-label="Réglages" className="glass size-11 rounded-full grid place-items-center text-white/85">
              <SlidersIcon size={20} />
            </motion.button>
          </div>
        </header>

        <div className={cls('relative flex-1', brief && phase === 'brief' ? 'min-h-[24%]' : 'min-h-[34%]')}>
          <div className="halo" aria-hidden="true" data-on={status === 'speaking' || status === 'listening'} />
          <Stage emotion={emotion} mouth={voice.mouth} headRef={head} className="stage absolute inset-0 h-full w-full" />
          <div className="absolute left-1/2 top-2 -translate-x-1/2">
            <span className="glass inline-flex h-8 items-center gap-2 whitespace-nowrap rounded-full px-3 text-[13px] font-medium text-white/85" role="status">
              <span className={cls('size-2 rounded-full', status === 'idle' ? 'bg-white/40' : 'bg-[#f0a978] pulse')} />
              {STATUS[status]}
              {count && <span className="text-white/55">· question {count.q} sur {count.total}</span>}
            </span>
          </div>
        </div>

        <div className="flex min-h-0 flex-col gap-3 pb-3">
          <div className="flex min-h-0 flex-col gap-3 overflow-y-auto rounded-[24px]">
          {heard && !(brief && phase === 'brief') && (
            <p className="m-0 self-end max-w-[85%] shrink-0 rounded-[18px] rounded-br-[6px] bg-white/[.14] px-3.5 py-2 text-[15px] leading-5 text-white/90 line-clamp-2">{heard}</p>
          )}

          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={said} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.28, ease: EASE }} className="glass shrink-0 rounded-[24px] px-4 py-3.5" aria-live="polite">
              <p className={cls('m-0 font-display text-[19px] leading-[26px] font-light', brief && phase === 'brief' && 'line-clamp-2')}>{said}</p>
              {!unlocked && (
                <button type="button" onClick={listenBrief} className="mt-2.5 inline-flex min-h-[44px] items-center gap-2 rounded-full bg-white/[.12] px-4 text-[15px] font-medium text-white">
                  <Speaker /> Écouter {NOM}
                </button>
              )}
              {created && phase === 'discussion' && (
                <p className="m-0 mt-2.5 text-[13px] leading-[18px] text-white/65">
                  Fiche créée : 01 Projets/{created}. Le démarrage de la session Claude Code depuis Mig arrive à l’étape suivante ; le brief est déjà dans la fiche.
                </p>
              )}
            </motion.div>
          </AnimatePresence>

          <AnimatePresence>
            {brief && phase === 'brief' && (
              <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }} transition={{ duration: 0.3, ease: EASE }} className="glass shrink-0 rounded-[24px] p-4">
                <p className="m-0 text-[12px] leading-4 font-semibold uppercase tracking-[.08em] text-[#f0a978]">Brief à lancer</p>
                <h2 className="m-0 mt-1 font-display text-[22px] leading-[26px] font-normal">{brief.nom}</h2>
                {brief.objectif && <p className="m-0 mt-1 text-[14px] leading-5 text-white/75">{brief.objectif}</p>}
                <ol className="m-0 mt-2 list-decimal pl-5 text-[14px] leading-5 text-white/85">
                  {brief.etapes.filter(Boolean).slice(0, 4).map((e, i) => (
                    <li key={i}>{e}</li>
                  ))}
                </ol>
                <div className="mt-3 flex gap-2">
                  <motion.button type="button" whileTap={{ scale: 0.96 }} onClick={() => void send('Go')} disabled={status === 'thinking'} className="copper min-h-[48px] flex-1 rounded-full text-[17px] font-semibold disabled:opacity-50">
                    Go, lance
                  </motion.button>
                  <motion.button type="button" whileTap={{ scale: 0.96 }} onClick={() => input.current?.focus()} className="min-h-[48px] rounded-full bg-white/[.12] px-5 text-[17px] font-medium">
                    Corriger
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              unlock();
              void send(typed);
            }}
            className="glass flex shrink-0 items-center gap-2 rounded-full p-1.5 pl-4"
          >
            <label htmlFor="associe-texte" className="sr-only">
              Écrire à {NOM}
            </label>
            <input
              id="associe-texte"
              ref={input}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={phase === 'interview' ? 'Ta réponse…' : phase === 'brief' ? 'Dis go, ou corrige…' : 'Parle-lui d’un projet…'}
              enterKeyHint="send"
              autoComplete="off"
              className="h-12 min-w-0 flex-1 bg-transparent text-[17px] text-white placeholder:text-white/50 outline-none"
            />
            <motion.button
              type="button"
              whileTap={{ scale: 0.9 }}
              onClick={mic}
              aria-label={dict.listening ? 'Arrêter l’écoute' : 'Parler'}
              aria-pressed={dict.listening}
              className={cls('copper size-12 shrink-0 rounded-full grid place-items-center', dict.listening && 'listening')}
            >
              <MicIcon size={22} />
            </motion.button>
          </form>
          {dict.error && <p className="m-0 -mt-1 text-center text-[13px] text-[#ffb4a8]">{dict.error}</p>}
        </div>
      </div>
    </section>
  );
}

function Speaker() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" />
    </svg>
  );
}
