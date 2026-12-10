import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { WeekStat } from '../vault/model';
import { cls } from './bits';

/** Barres : tâches cochées par semaine. Toucher une barre affiche son détail. */
export function WeeksChart({ data, height = 128 }: { data: WeekStat[]; height?: number }) {
  const [sel, setSel] = useState(data.length - 1);
  useEffect(() => {
    setSel(data.length - 1);
  }, [data.length]);
  const max = Math.max(1, ...data.map((d) => d.done));
  const cur = data[sel];
  const cols = { gridTemplateColumns: `repeat(${Math.max(1, data.length)}, minmax(0, 1fr))` };

  return (
    <figure className="m-0 bg-card rounded-[14px] p-4 flex flex-col gap-3">
      <figcaption className="flex flex-col">
        <span className="text-[15px] leading-5 font-semibold">Tâches faites par semaine</span>
        <span className="text-[13px] leading-[18px] text-sub" aria-live="polite">
          {cur ? `Semaine du ${cur.label} : ${cur.done} sur ${cur.total}` : 'Pas encore de semaine datée dans le planning'}
        </span>
      </figcaption>
      {data.length > 0 && (
        <div className="flex flex-col gap-1.5">
          <div className="grid items-end border-b border-sep" style={{ ...cols, height }}>
            {data.map((d, i) => {
              const on = i === sel;
              const h = Math.max(3, Math.round((d.done / max) * (height - 26)));
              return (
                <button
                  key={d.start}
                  type="button"
                  aria-pressed={on}
                  aria-label={`Semaine du ${d.label} : ${d.done} tâches faites sur ${d.total}`}
                  onClick={() => setSel(i)}
                  className="h-full flex flex-col items-center justify-end gap-1"
                >
                  <span className={cls('text-[12px] leading-4 font-semibold tabular-nums transition-opacity', on ? 'opacity-100' : 'opacity-0')}>{d.done}</span>
                  <motion.span
                    className="block w-[22px] rounded-t-[4px] bg-accent"
                    initial={{ height: 0 }}
                    animate={{ height: h, opacity: on ? 1 : 0.7 }}
                    transition={{ type: 'spring', stiffness: 210, damping: 26, delay: 0.15 + i * 0.05 }}
                  />
                </button>
              );
            })}
          </div>
          <div className="grid" style={cols}>
            {data.map((d) => (
              <span key={d.start} className="text-[12px] leading-4 text-sub text-center">
                {d.label}
              </span>
            ))}
          </div>
        </div>
      )}
    </figure>
  );
}
