import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { mondayOf, rangeLabel, today } from '../lib/dates';
import { Card, EASE, TaskRow } from '../ui/bits';
import { ChevronLeft, ChevronRight, PlusIcon } from '../ui/Icons';
import { datedWeeks, weekIndex } from '../vault/parse';
import { useVault } from '../vault/store';
import { useProjects } from './useProjects';

export function Planning() {
  const v = useVault();
  const { colorFor } = useProjects();
  const day = today();
  const weeks = datedWeeks(v.weeks);
  const [idx, setIdx] = useState(() => weekIndex(weeks, day));
  const [dir, setDir] = useState(0);
  const [draft, setDraft] = useState('');
  useEffect(() => {
    if (idx >= weeks.length || idx < 0) setIdx(weekIndex(weeks, day));
  }, [weeks.length, idx, day, weeks]);
  const w = weeks[idx];
  const done = w ? w.tasks.filter((t) => t.done).length : 0;
  const isCurrent = !!w && w.start! <= day && day <= w.end!;

  const go = (d: number) => {
    setDir(d);
    setIdx((i) => Math.min(weeks.length - 1, Math.max(0, i + d)));
  };

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    if (!draft.trim()) return;
    v.addTask(draft, undefined, w?.start ?? mondayOf(day));
    setDraft('');
  };

  return (
    <div className="flex flex-col gap-5 px-5">
      <header className="pt-[max(env(safe-area-inset-top),20px)]">
        <h1 className="m-0 pt-4 text-[34px] leading-[41px] font-bold tracking-[-0.4px]">Planning</h1>
      </header>

      {w ? (
        <>
          <div className="flex items-center justify-between gap-2">
            <button type="button" aria-label="Semaine précédente" disabled={idx <= 0} onClick={() => go(-1)} className="size-11 rounded-full bg-card text-accent grid place-items-center disabled:opacity-40">
              <ChevronLeft />
            </button>
            <div className="text-center min-w-0" aria-live="polite">
              <p className="m-0 text-[17px] leading-[22px] font-semibold">{rangeLabel(w.start!, w.end!)}</p>
              <p className="m-0 text-[13px] leading-[18px] text-sub">{[isCurrent ? 'Cette semaine' : '', w.name].filter(Boolean).join(' · ') || `${done} sur ${w.tasks.length} faites`}</p>
            </div>
            <button type="button" aria-label="Semaine suivante" disabled={idx >= weeks.length - 1} onClick={() => go(1)} className="size-11 rounded-full bg-card text-accent grid place-items-center disabled:opacity-40">
              <ChevronRight />
            </button>
          </div>

          <AnimatePresence mode="popLayout" initial={false} custom={dir}>
            <motion.div
              key={w.start}
              custom={dir}
              initial={{ opacity: 0, x: dir * 40 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: dir * -40 }}
              transition={{ duration: 0.28, ease: EASE }}
              className="flex flex-col gap-3"
            >
              <div className="flex flex-col gap-2">
                <div className="flex justify-between text-[15px] leading-5">
                  <span>
                    {done} sur {w.tasks.length} faites
                  </span>
                  <span className="text-sub">{w.tasks.length ? Math.round((done / w.tasks.length) * 100) : 0} %</span>
                </div>
                <div className="h-2 rounded-full bg-track overflow-hidden">
                  <motion.div className="h-full rounded-full bg-btn" initial={false} animate={{ width: `${w.tasks.length ? (done / w.tasks.length) * 100 : 0}%` }} transition={{ duration: 0.6, ease: EASE }} />
                </div>
              </div>
              {w.tasks.length ? (
                <Card className="overflow-hidden">
                  <ul className="m-0 p-0 list-none">
                    {w.tasks.map((t) => (
                      <TaskRow key={t.line + t.raw} task={t} onToggle={() => v.toggle(t)} color={colorFor} />
                    ))}
                  </ul>
                </Card>
              ) : (
                <Card className="p-4 text-[15px] text-sub">Aucune tâche cette semaine.</Card>
              )}
            </motion.div>
          </AnimatePresence>
        </>
      ) : (
        <Card className="p-4 text-[15px] leading-5 text-sub">Pas encore de semaine dans le planning. Ajoute une tâche : je crée la semaine en cours.</Card>
      )}

      <form onSubmit={add} className="flex flex-col gap-1.5">
        <label htmlFor="ajout-semaine" className="text-[13px] leading-[18px] font-semibold uppercase tracking-[.04em] text-sub">
          Ajouter à {w ? 'cette semaine-là' : 'la semaine en cours'}
        </label>
        <div className="field-card flex items-center gap-1.5 bg-card rounded-[14px] p-1.5 pl-4">
          <input id="ajout-semaine" value={draft} onChange={(e) => setDraft(e.target.value)} enterKeyHint="done" className="flex-1 min-w-0 h-11 bg-transparent text-[17px] outline-none placeholder:text-sub" placeholder="ex. Appeler le client 14h" />
          <motion.button whileTap={{ scale: 0.9 }} type="submit" aria-label="Ajouter la tâche" disabled={!draft.trim()} className="size-11 rounded-full bg-btn text-white grid place-items-center disabled:opacity-40">
            <PlusIcon size={20} />
          </motion.button>
        </div>
      </form>
    </div>
  );
}
