import { motion } from 'motion/react';
import { useEffect, useMemo, useState } from 'react';
import { longDay, today } from '../lib/dates';
import { Card, CountUp, EASE, Ring, SectionTitle, TaskRow, cls, itemVariants, listVariants } from '../ui/bits';
import { FlameIcon, MicIcon, SlidersIcon } from '../ui/Icons';
import { WeeksChart } from '../ui/WeeksChart';
import { history, journalStreak, pickTop3, weekDays } from '../vault/model';
import { containingWeek } from '../vault/parse';
import { useVault } from '../vault/store';
import { SyncLine } from './SyncLine';
import { useProjects } from './useProjects';

function useTop3(day: string) {
  const v = useVault();
  const i = containingWeek(v.weeks, day);
  const tasks = i >= 0 ? v.weeks[i].tasks : [];
  const key = 'mig.top3.' + day;
  const [saved, setSaved] = useState<string[] | null>(() => {
    try {
      return JSON.parse(localStorage.getItem(key) || 'null') as string[] | null;
    } catch {
      return null;
    }
  });
  const res = useMemo(() => pickTop3(tasks, saved), [tasks, saved]);
  useEffect(() => {
    if (!res.keys.length || JSON.stringify(res.keys) === JSON.stringify(saved)) return;
    localStorage.setItem(key, JSON.stringify(res.keys));
    setSaved(res.keys);
  }, [key, res.keys, saved]);
  return { week: i >= 0 ? v.weeks[i] : null, top: res.top };
}

export function Home({ onSettings, onMic, onTab }: { onSettings: () => void; onMic: () => void; onTab: (t: 'planning' | 'stats') => void }) {
  const v = useVault();
  const day = today();
  const { week, top } = useTop3(day);
  const { all, active, colorFor } = useProjects();
  const shown = (active.length ? active : all).slice(0, 4);
  const journal = useMemo(() => new Set(v.snap.journal.map((j) => j.name)), [v.snap.journal]);
  const streak = journalStreak(journal, day);
  const days = weekDays(day, journal);
  const weekDone = week ? week.tasks.filter((t) => t.done).length : 0;
  const weekTotal = week ? week.tasks.length : 0;
  const weekPct = weekTotal ? Math.round((weekDone / weekTotal) * 100) : 0;
  const hist = history(v.weeks, day, 6);
  const topDone = top.filter((t) => t.done).length;

  return (
    <motion.div variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-7">
      <motion.header variants={itemVariants} className="px-5 pt-[max(env(safe-area-inset-top),20px)] flex items-end justify-between gap-3">
        <div className="flex flex-col gap-0.5 pt-4 min-w-0">
          <p className="m-0 text-[13px] leading-[18px] font-semibold uppercase tracking-[.04em] text-sub">{longDay(day)}</p>
          <h1 className="m-0 text-[34px] leading-[41px] font-bold tracking-[-0.4px]">Aujourd’hui</h1>
        </div>
        <div className="flex gap-2 pb-0.5">
          <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={onMic} aria-label="Dicter une tâche ou une note" className="size-11 rounded-full bg-btn text-white grid place-items-center">
            <MicIcon />
          </motion.button>
          <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={onSettings} aria-label="Réglages" className="size-11 rounded-full bg-card text-accent grid place-items-center">
            <SlidersIcon />
          </motion.button>
        </div>
      </motion.header>

      <motion.div variants={itemVariants} className="px-5 -mt-5">
        <SyncLine onSettings={onSettings} />
      </motion.div>

      {v.snap.source === 'demo' && (
        <motion.div variants={itemVariants} className="px-5 -mt-3">
          <Card className="p-4 flex flex-col gap-3">
            <p className="m-0 text-[15px] leading-5">
              Ce sont des <strong>données d’exemple</strong>. Connecte ton coffre Obsidian pour voir tes vraies tâches et tes projets.
            </p>
            <button type="button" onClick={onSettings} className="self-start min-h-11 px-4 rounded-full bg-btn text-white text-[15px] font-semibold">
              Connecter mon coffre
            </button>
          </Card>
        </motion.div>
      )}

      <motion.section variants={itemVariants} aria-label="Résumé" className="px-5 grid grid-cols-3 gap-2.5">
        <Tile label="Top 3" sub="aujourd’hui">
          <CountUp value={topDone} />/{top.length || 3}
        </Tile>
        <Tile label="Journal" sub="d’affilée" icon={<span className="text-warn"><FlameIcon size={14} /></span>}>
          <CountUp value={streak} /> j
        </Tile>
        <Tile label="Semaine" sub="tâches faites">
          <CountUp value={weekDone} />/{weekTotal}
        </Tile>
      </motion.section>

      <motion.section variants={itemVariants} className="px-5 flex flex-col gap-1">
        <SectionTitle
          aside={
            <button type="button" onClick={() => onTab('planning')} className="min-h-11 text-[15px] text-accent">
              Planning
            </button>
          }
        >
          Top 3 du jour
        </SectionTitle>
        {top.length ? (
          <Card className="overflow-hidden">
            <ul className="m-0 p-0 list-none">
              {top.map((t) => (
                <TaskRow key={t.raw + t.line} task={t} onToggle={() => v.toggle(t)} color={colorFor} />
              ))}
            </ul>
          </Card>
        ) : (
          <Card className="p-4 text-[15px] leading-5 text-sub">
            {week ? 'Tout est fait pour cette semaine. Bravo.' : 'Pas encore de semaine en cours dans le planning. Ajoute une tâche : je crée la semaine.'}
          </Card>
        )}
        <p className="m-0 mt-1 text-[12px] leading-4 text-sub">Choisi le matin parmi les tâches de la semaine ; ⭐ ou !! passe en premier.</p>
      </motion.section>

      {shown.length > 0 && (
        <motion.section variants={itemVariants} className="px-5 flex flex-col gap-1">
          <SectionTitle>Projets</SectionTitle>
          <div className="grid grid-cols-2 gap-2.5">
            {shown.map((p, i) => (
              <Card key={p.path} className="p-3.5 flex flex-col gap-2.5">
                <div className="flex flex-col min-w-0">
                  <span className="text-[16px] leading-[21px] font-semibold break-words">{p.name}</span>
                  <span className="text-[13px] leading-[18px] text-sub first-letter:uppercase">{p.statut}</span>
                </div>
                <div className="flex items-center gap-2.5">
                  <Ring pct={p.pct} color={p.color} label={p.pct == null ? `${p.name} : pas de tâche` : `${p.name} : ${p.pct} % fait`} delay={0.2 + i * 0.08} />
                  <span className="text-[22px] leading-7 font-bold">{p.pct == null ? '—' : <><CountUp value={p.pct} /> %</>}</span>
                </div>
                {p.next && (
                  <div className="flex flex-col gap-0.5">
                    <span className="text-[12px] leading-4 font-semibold uppercase tracking-[.03em] text-sub">Prochaine étape</span>
                    <span className="text-[15px] leading-5">{p.next}</span>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </motion.section>
      )}

      <motion.section variants={itemVariants} className="px-5 flex flex-col gap-1">
        <SectionTitle>Cette semaine</SectionTitle>
        <Card className="p-4 flex flex-col gap-3.5">
          <div className="grid grid-cols-7 gap-1">
            {days.map((d) => (
              <div key={d.iso} className="flex flex-col items-center gap-1" aria-label={`${d.iso}${d.isToday ? ', aujourd’hui' : ''}${d.journal ? ', journal écrit' : ''}`}>
                <span aria-hidden="true" className="text-[12px] leading-4 font-semibold text-sub">{d.letter}</span>
                <span aria-hidden="true" className={cls('size-8 rounded-full grid place-items-center text-[15px]', d.isToday && 'bg-btn text-white font-bold')}>
                  {d.n}
                </span>
                <motion.span aria-hidden="true" className={cls('size-1.5 rounded-full', d.journal ? 'bg-good' : 'bg-transparent')} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ delay: 0.3, type: 'spring', stiffness: 400, damping: 18 }} />
              </div>
            ))}
          </div>
          <div className="flex flex-col gap-2">
            <div className="flex justify-between gap-3 text-[15px] leading-5">
              <span>
                {weekDone} tâche{weekDone > 1 ? 's' : ''} sur {weekTotal}
              </span>
              <span className="text-sub">{weekPct} %</span>
            </div>
            <div className="h-2 rounded-full bg-track overflow-hidden">
              <motion.div className="h-full rounded-full bg-btn" initial={{ width: 0 }} animate={{ width: `${weekPct}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.25 }} />
            </div>
          </div>
          <p className="m-0 flex items-center gap-1.5 text-[12px] leading-4 text-sub">
            <span className="size-1.5 rounded-full bg-good" aria-hidden="true" />
            Note de journal écrite ce jour-là
          </p>
        </Card>
      </motion.section>

      <motion.section variants={itemVariants} className="px-5 flex flex-col gap-1">
        <SectionTitle
          aside={
            <button type="button" onClick={() => onTab('stats')} className="min-h-11 text-[15px] text-accent">
              Tout voir
            </button>
          }
        >
          Stats
        </SectionTitle>
        <WeeksChart data={hist} />
      </motion.section>
    </motion.div>
  );
}

function Tile({ label, sub, icon, children }: { label: string; sub: string; icon?: React.ReactNode; children: React.ReactNode }) {
  return (
    <div className="bg-card rounded-[14px] p-3 flex flex-col gap-0.5 min-w-0">
      <span className="text-[13px] leading-[18px] font-semibold text-sub flex items-center gap-1">
        {label}
        {icon}
      </span>
      <span className="text-[24px] leading-[30px] font-bold">{children}</span>
      <span className="text-[12px] leading-4 text-sub">{sub}</span>
    </div>
  );
}
