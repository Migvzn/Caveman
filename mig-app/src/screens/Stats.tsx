import { motion } from 'motion/react';
import { useMemo } from 'react';
import { today } from '../lib/dates';
import { Card, CountUp, EASE, SectionTitle, itemVariants, listVariants } from '../ui/bits';
import { WeeksChart } from '../ui/WeeksChart';
import { history, journalStreak } from '../vault/model';
import { useVault } from '../vault/store';
import { useProjects } from './useProjects';

export function Stats() {
  const v = useVault();
  const { all } = useProjects();
  const day = today();
  const journal = useMemo(() => new Set(v.snap.journal.map((j) => j.name)), [v.snap.journal]);
  const hist = history(v.weeks, day, 8);
  const doneAll = v.weeks.reduce((n, w) => n + w.tasks.filter((t) => t.done).length, 0);

  return (
    <motion.div variants={listVariants} initial="hidden" animate="show" className="flex flex-col gap-6 px-5">
      <motion.header variants={itemVariants} className="pt-[max(env(safe-area-inset-top),20px)]">
        <h1 className="m-0 pt-4 text-[34px] leading-[41px] font-bold tracking-[-0.4px]">Stats</h1>
      </motion.header>

      <motion.section variants={itemVariants} aria-label="Chiffres" className="grid grid-cols-3 gap-2.5">
        {[
          { label: 'Série', value: journalStreak(journal, day), sub: 'jours de journal' },
          { label: 'Journal', value: journal.size, sub: 'notes en tout' },
          { label: 'Faites', value: doneAll, sub: 'tâches cochées' },
        ].map((x) => (
          <div key={x.label} className="bg-card rounded-[14px] p-3 flex flex-col gap-0.5 min-w-0">
            <span className="text-[13px] leading-[18px] font-semibold text-sub">{x.label}</span>
            <span className="text-[24px] leading-[30px] font-bold">
              <CountUp value={x.value} />
            </span>
            <span className="text-[12px] leading-4 text-sub">{x.sub}</span>
          </div>
        ))}
      </motion.section>

      <motion.section variants={itemVariants}>
        <WeeksChart data={hist} height={150} />
      </motion.section>

      <motion.section variants={itemVariants} className="flex flex-col gap-1">
        <SectionTitle>Avancement des projets</SectionTitle>
        {all.length ? (
          <Card className="p-4 flex flex-col gap-4">
            {all.map((p, i) => (
              <div key={p.path} className="flex flex-col gap-1.5">
                <div className="flex justify-between gap-3 text-[15px] leading-5">
                  <span className="font-semibold truncate">{p.name}</span>
                  <span className="text-sub tabular-nums shrink-0">{p.pct == null ? 'pas de tâche' : `${p.done}/${p.total} · ${p.pct} %`}</span>
                </div>
                <div className="h-2 rounded-full bg-track overflow-hidden">
                  <motion.div className="h-full rounded-full" style={{ background: p.color }} initial={{ width: 0 }} animate={{ width: `${p.pct ?? 0}%` }} transition={{ duration: 0.9, ease: EASE, delay: 0.2 + i * 0.06 }} />
                </div>
              </div>
            ))}
          </Card>
        ) : (
          <Card className="p-4 text-[15px] text-sub">Aucune note projet trouvée.</Card>
        )}
      </motion.section>
    </motion.div>
  );
}
