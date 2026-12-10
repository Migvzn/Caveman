import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Home } from './screens/Home';
import { Notes } from './screens/Notes';
import { Planning } from './screens/Planning';
import { QuickAdd } from './screens/QuickAdd';
import { Settings } from './screens/Settings';
import { Stats } from './screens/Stats';
import { EASE, cls } from './ui/bits';
import { CalendarIcon, ChartIcon, HomeIcon, MicIcon, NoteIcon, PlusIcon } from './ui/Icons';
import { VaultProvider, useVault } from './vault/store';

type Tab = 'home' | 'planning' | 'notes' | 'stats';

const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: 'home', label: 'Accueil', icon: <HomeIcon /> },
  { id: 'planning', label: 'Planning', icon: <CalendarIcon /> },
  { id: 'notes', label: 'Notes', icon: <NoteIcon /> },
  { id: 'stats', label: 'Stats', icon: <ChartIcon /> },
];

export default function App() {
  return (
    <MotionConfig reducedMotion="user">
      <VaultProvider>
        <Shell />
      </VaultProvider>
    </MotionConfig>
  );
}

function Shell() {
  const [tab, setTab] = useState<Tab>('home');
  const [settings, setSettings] = useState(false);
  const [add, setAdd] = useState<null | { dictate: boolean }>(null);
  const openSettings = useCallback(() => setSettings(true), []);
  const closeSettings = useCallback(() => setSettings(false), []);
  const closeAdd = useCallback(() => setAdd(null), []);

  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [tab]);

  return (
    <div className="min-h-dvh bg-bg text-ink font-sans">
      <main className="mx-auto max-w-[520px] pb-[calc(150px+env(safe-area-inset-bottom))]">
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={tab} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.22, ease: EASE }}>
            {tab === 'home' && <Home onSettings={openSettings} onMic={() => setAdd({ dictate: true })} onTab={setTab} />}
            {tab === 'planning' && <Planning />}
            {tab === 'notes' && <Notes />}
            {tab === 'stats' && <Stats />}
          </motion.div>
        </AnimatePresence>
      </main>

      <div className="fixed inset-x-0 bottom-[calc(57px+env(safe-area-inset-bottom))] z-30 mx-auto max-w-[520px] px-4 pb-2 pointer-events-none">
        <div className="pointer-events-auto flex items-center gap-1.5 bg-card rounded-[16px] p-1.5 pl-4 shadow-[0_2px_14px_rgba(0,0,0,.10)] border border-sep">
          <button type="button" onClick={() => setAdd({ dictate: false })} aria-label="Ajouter une tâche ou une note" className="flex-1 min-w-0 h-11 text-left text-[17px] text-sub truncate">
            Une tâche, une note, une idée…
          </button>
          <motion.button type="button" whileTap={{ scale: 0.88 }} onClick={() => setAdd({ dictate: true })} aria-label="Dicter" className="size-11 rounded-full bg-fill text-accent grid place-items-center shrink-0">
            <MicIcon size={20} />
          </motion.button>
          <motion.button type="button" whileTap={{ scale: 0.88 }} onClick={() => setAdd({ dictate: false })} aria-label="Ajouter" className="size-11 rounded-full bg-btn text-white grid place-items-center shrink-0">
            <PlusIcon size={20} />
          </motion.button>
        </div>
      </div>

      <nav aria-label="Navigation" className="fixed inset-x-0 bottom-0 z-30 border-t border-sep bg-[color-mix(in_srgb,var(--app-bg)_86%,transparent)] backdrop-blur-xl pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto max-w-[520px] grid grid-cols-4 px-2 pt-1.5">
          {TABS.map((t) => {
            const on = t.id === tab;
            return (
              <button
                key={t.id}
                type="button"
                aria-current={on ? 'page' : undefined}
                onClick={() => setTab(t.id)}
                className={cls('min-h-[50px] flex flex-col items-center justify-center gap-0.5 text-[11px] leading-[13px] font-semibold transition-colors', on ? 'text-accent' : 'text-sub')}
              >
                <motion.span animate={on ? { y: [0, -3, 0], scale: [1, 1.08, 1] } : { y: 0, scale: 1 }} transition={{ duration: 0.32, ease: EASE }}>
                  {t.icon}
                </motion.span>
                {t.label}
              </button>
            );
          })}
        </div>
      </nav>

      <QuickAdd open={!!add} dictate={!!add?.dictate} onClose={closeAdd} />
      <Settings open={settings} onClose={closeSettings} />
      <Toast />
    </div>
  );
}

function Toast() {
  const { notice } = useVault();
  return (
    <div className="fixed inset-x-0 top-[max(env(safe-area-inset-top),10px)] z-[60] flex justify-center px-4 pointer-events-none" role="status" aria-live="polite">
      <AnimatePresence>
        {notice && (
          <motion.div
            key={notice.id}
            initial={{ opacity: 0, y: -24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -16, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
            className={cls('max-w-[440px] rounded-full px-4 py-2.5 text-[15px] leading-5 font-semibold shadow-[0_6px_24px_rgba(0,0,0,.16)]', notice.kind === 'error' ? 'bg-danger text-white' : 'bg-ink text-bg')}
          >
            {notice.text}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
