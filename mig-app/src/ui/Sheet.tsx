import { AnimatePresence, motion, useDragControls } from 'motion/react';
import { useEffect, useRef, type ReactNode } from 'react';
import { CloseIcon } from './Icons';

/** Feuille qui glisse depuis le bas, comme sur iOS ; on la ferme en la tirant vers le bas */
export function Sheet({ open, onClose, title, children, tall }: { open: boolean; onClose: () => void; title: string; children: ReactNode; tall?: boolean }) {
  const drag = useDragControls();
  const opener = useRef<Element | null>(null);

  useEffect(() => {
    if (!open) return;
    opener.current = document.activeElement;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
      if (opener.current instanceof HTMLElement) opener.current.focus();
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <>
          <motion.div key="voile" className="fixed inset-0 z-40 bg-black/40" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} aria-hidden="true" />
          <motion.div
            key="feuille"
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="fixed inset-x-0 bottom-0 z-50 mx-auto max-w-[520px] bg-bg rounded-t-[20px] flex flex-col max-h-[92dvh] pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_30px_rgba(0,0,0,.18)]"
            style={tall ? { height: '92dvh' } : undefined}
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', stiffness: 380, damping: 38 }}
            drag="y"
            dragControls={drag}
            dragListener={false}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.7 }}
            onDragEnd={(_e, info) => {
              if (info.offset.y > 110 || info.velocity.y > 600) onClose();
            }}
          >
            <div className="touch-none cursor-grab" onPointerDown={(e) => drag.start(e)}>
              <div className="pt-2 grid place-items-center">
                <span className="h-[5px] w-9 rounded-full bg-track" />
              </div>
              <div className="flex items-center justify-between pl-5 pr-3 pt-1 pb-1">
                <h2 className="m-0 text-[20px] leading-[25px] font-bold">{title}</h2>
                <button type="button" onClick={onClose} aria-label="Fermer" className="size-11 grid place-items-center rounded-full text-sub">
                  <span className="size-[30px] rounded-full bg-fill grid place-items-center">
                    <CloseIcon size={14} />
                  </span>
                </button>
              </div>
            </div>
            <div className="overflow-y-auto overscroll-contain px-5 pb-6 pt-2 flex-1">{children}</div>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
