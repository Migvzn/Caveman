import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { relTime } from '../lib/dates';
import { useVault } from '../vault/store';

export function SyncLine({ onSettings }: { onSettings: () => void }) {
  const v = useVault();
  const [, tick] = useState(0);
  useEffect(() => {
    const t = setInterval(() => tick((x) => x + 1), 30_000);
    return () => clearInterval(t);
  }, []);
  if (v.snap.source === 'demo') return null;
  if (v.error)
    return (
      <button type="button" onClick={onSettings} className="text-left text-[13px] leading-[18px] text-danger min-h-6">
        {v.error}
      </button>
    );
  return (
    <p className="m-0 text-[13px] leading-[18px] text-sub flex items-center gap-1.5" aria-live="polite">
      {v.syncing ? (
        <>
          <motion.span className="size-1.5 rounded-full bg-accent" animate={{ opacity: [0.3, 1, 0.3] }} transition={{ duration: 1.2, repeat: Infinity }} aria-hidden="true" />
          Synchronisation…
        </>
      ) : (
        <>À jour · {relTime(v.snap.loadedAt)}</>
      )}
    </p>
  );
}
