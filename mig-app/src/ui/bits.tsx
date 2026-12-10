import { animate, motion, useReducedMotion } from 'motion/react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { Task } from '../vault/types';

export function cls(...xs: (string | false | null | undefined)[]) {
  return xs.filter(Boolean).join(' ');
}

export const EASE = [0.22, 1, 0.36, 1] as const;

/** Cascade d'apparition des blocs d'un écran */
export const listVariants = { hidden: {}, show: { transition: { staggerChildren: 0.06, delayChildren: 0.04 } } };
export const itemVariants = {
  hidden: { opacity: 0, y: 14 },
  show: { opacity: 1, y: 0, transition: { type: 'spring' as const, stiffness: 320, damping: 30 } },
};

/** Un nombre qui défile jusqu'à sa valeur */
export function CountUp({ value }: { value: number }) {
  const reduce = useReducedMotion();
  const [shown, setShown] = useState(reduce ? value : 0);
  const from = useRef(reduce ? value : 0);
  useEffect(() => {
    if (reduce) {
      setShown(value);
      return;
    }
    const c = animate(from.current, value, {
      duration: 0.7,
      ease: EASE,
      onUpdate: (x) => {
        from.current = x;
        setShown(Math.round(x));
      },
    });
    return () => c.stop();
  }, [value, reduce]);
  return <span className="tabular-nums">{shown}</span>;
}

/** Case ronde qui se remplit, petit rebond et coche dessinée */
export function Check({ done, onToggle, label }: { done: boolean; onToggle: () => void; label: string }) {
  return (
    <motion.button type="button" aria-label={label} aria-pressed={done} onClick={onToggle} whileTap={{ scale: 0.82 }} className="size-11 shrink-0 grid place-items-center">
      <motion.span
        animate={{ scale: done ? [1, 1.22, 1] : 1 }}
        transition={{ duration: 0.36, ease: EASE }}
        className={cls('size-6 rounded-full border-2 grid place-items-center transition-colors duration-200', done ? 'bg-btn border-btn' : 'border-ring')}
      >
        <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="#fff" strokeWidth={3.2} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <motion.path d="M5 12.5l4.5 4.5L19 7.5" initial={false} animate={{ pathLength: done ? 1 : 0, opacity: done ? 1 : 0 }} transition={{ duration: 0.28, delay: done ? 0.08 : 0 }} />
        </svg>
      </motion.span>
    </motion.button>
  );
}

/** Anneau d'avancement qui se trace à l'apparition */
export function Ring({ pct, color, size = 56, label, delay = 0 }: { pct: number | null; color: string; size?: number; label: string; delay?: number }) {
  const p = Math.max(0, Math.min(100, pct ?? 0)) / 100;
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label={label} className="shrink-0">
      <circle cx="32" cy="32" r="27" fill="none" strokeWidth="8" style={{ stroke: 'var(--app-track)' }} />
      <motion.circle
        cx="32"
        cy="32"
        r="27"
        fill="none"
        strokeWidth="8"
        strokeLinecap="round"
        transform="rotate(-90 32 32)"
        style={{ stroke: color }}
        initial={{ pathLength: 0, opacity: 0 }}
        animate={{ pathLength: p, opacity: p > 0 ? 1 : 0 }}
        transition={{ duration: 1.1, ease: EASE, delay }}
      />
    </svg>
  );
}

export function SectionTitle({ children, aside }: { children: ReactNode; aside?: ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-3 min-h-11">
      <h2 className="m-0 text-[20px] leading-[25px] font-bold">{children}</h2>
      {aside}
    </div>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cls('bg-card rounded-[14px]', className)}>{children}</div>;
}

export function TaskRow({ task, onToggle, color }: { task: Task; onToggle: () => void; color?: (name: string) => string }) {
  return (
    <motion.li layout="position" className="flex items-center gap-2 py-1.5 pr-4 pl-1 border-t border-sep first:border-t-0">
      <Check done={task.done} onToggle={onToggle} label={(task.done ? 'Décocher : ' : 'Cocher : ') + task.label} />
      <div className="min-w-0 flex-1 py-1">
        <p className={cls('m-0 text-[17px] leading-[22px] line-through transition-[color,text-decoration-color] duration-300', task.done ? 'text-sub decoration-sub' : 'decoration-transparent')}>
          {task.label}
        </p>
        {task.projects.length > 0 && (
          <p className="m-0 mt-0.5 text-[13px] leading-[18px] text-sub flex items-center gap-1.5">
            <span className="size-2 rounded-full shrink-0" style={{ background: color ? color(task.projects[0]) : 'var(--app-sub)' }} aria-hidden="true" />
            {task.projects.join(', ')}
          </p>
        )}
      </div>
      {task.time && <span className="text-[15px] leading-5 text-sub tabular-nums shrink-0">{task.time}</span>}
    </motion.li>
  );
}

export function Segmented<T extends string>({ value, options, onChange, label, id }: { value: T; options: { value: T; label: string }[]; onChange: (v: T) => void; label: string; id: string }) {
  return (
    <div role="tablist" aria-label={label} className="grid bg-fill rounded-[10px] p-0.5" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => {
        const on = o.value === value;
        return (
          <button key={o.value} type="button" role="tab" aria-selected={on} onClick={() => onChange(o.value)} className="relative min-h-9 rounded-[8px] text-[14px] font-semibold">
            {on && <motion.span layoutId={`seg-${id}`} className="absolute inset-0 rounded-[8px] bg-card shadow-[0_1px_3px_rgba(0,0,0,.12)]" transition={{ type: 'spring', stiffness: 420, damping: 34 }} />}
            <span className={cls('relative', on ? 'text-ink' : 'text-sub')}>{o.label}</span>
          </button>
        );
      })}
    </div>
  );
}
