import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { useDictation } from '../lib/speech';
import { Segmented, cls } from '../ui/bits';
import { MicIcon } from '../ui/Icons';
import { Sheet } from '../ui/Sheet';
import { useVault } from '../vault/store';
import { useProjects } from './useProjects';

type Kind = 'task' | 'note';

export function QuickAdd({ open, dictate, onClose }: { open: boolean; dictate: boolean; onClose: () => void }) {
  const v = useVault();
  const { active } = useProjects();
  const [kind, setKind] = useState<Kind>('task');
  const [text, setText] = useState('');
  const [project, setProject] = useState<string>('');
  const base = useRef('');
  const field = useRef<HTMLTextAreaElement>(null);

  const dict = useDictation((said, final) => {
    const joined = (base.current ? base.current.replace(/\s*$/, ' ') : '') + said.trim();
    setText(joined);
    if (final) base.current = joined;
  });

  useEffect(() => {
    if (!open) {
      dict.stop();
      return;
    }
    setText('');
    base.current = '';
    if (dictate) dict.start();
    else setTimeout(() => field.current?.focus(), 250);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, dictate]);

  const submit = (e?: React.FormEvent) => {
    e?.preventDefault();
    if (!text.trim()) return;
    dict.stop();
    if (kind === 'task') v.addTask(text, project || undefined);
    else v.addNote(text);
    onClose();
  };

  const mic = () => {
    if (dict.listening) dict.stop();
    else {
      base.current = text;
      dict.start();
    }
  };

  return (
    <Sheet open={open} onClose={onClose} title="Ajouter">
      <form onSubmit={submit} className="flex flex-col gap-4">
        <Segmented
          id="ajout"
          label="Type d’ajout"
          value={kind}
          onChange={setKind}
          options={[
            { value: 'task', label: 'Tâche' },
            { value: 'note', label: 'Note' },
          ]}
        />
        <div className="flex flex-col gap-1.5">
          <label htmlFor="ajout-texte" className="text-[13px] leading-[18px] font-semibold uppercase tracking-[.04em] text-sub">
            {kind === 'task' ? 'La tâche, pour cette semaine' : 'La note, pour la boîte de réception'}
          </label>
          <div className="field-card bg-card rounded-lg flex items-start gap-2 p-2 pl-4">
            <textarea
              id="ajout-texte"
              ref={field}
              value={text}
              onChange={(e) => setText(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey && kind === 'task') submit(e);
              }}
              rows={kind === 'task' ? 2 : 5}
              className="flex-1 min-w-0 py-2 bg-transparent text-[17px] leading-[22px] outline-none resize-none placeholder:text-sub"
              placeholder={kind === 'task' ? 'ex. Appeler le client demain 10h' : 'Une idée, un lien, ce que tu veux garder'}
            />
            <motion.button
              type="button"
              onClick={mic}
              whileTap={{ scale: 0.88 }}
              aria-label={dict.listening ? 'Arrêter la dictée' : 'Dicter'}
              aria-pressed={dict.listening}
              className={cls('relative size-11 shrink-0 rounded-lg grid place-items-center', dict.listening ? 'bg-btn text-btn-ink' : 'bg-fill text-accent')}
            >
              <AnimatePresence>
                {dict.listening && (
                  <motion.span
                    className="absolute inset-0 rounded-lg border-2 border-btn"
                    initial={{ scale: 1, opacity: 0.8 }}
                    animate={{ scale: [1, 1.45], opacity: [0.7, 0] }}
                    exit={{ opacity: 0 }}
                    transition={{ duration: 1.1, repeat: Infinity, ease: 'easeOut' }}
                    aria-hidden="true"
                  />
                )}
              </AnimatePresence>
              <MicIcon size={20} />
            </motion.button>
          </div>
          <p className="m-0 min-h-4 text-[12px] leading-4 text-sub" aria-live="polite">
            {dict.error ?? (dict.listening ? 'Je t’écoute…' : kind === 'task' ? 'Mets ⭐ ou !! pour la passer dans ton top 3.' : '')}
          </p>
        </div>

        {kind === 'task' && active.length > 0 && (
          <fieldset className="m-0 p-0 border-0 flex flex-col gap-1.5">
            <legend className="mb-1.5 text-[13px] leading-[18px] font-semibold uppercase tracking-[.04em] text-sub">Projet</legend>
            <div className="flex flex-wrap gap-2">
              {[{ name: '', color: 'var(--app-sub)' }, ...active].map((p) => {
                const on = project === p.name;
                return (
                  <motion.button
                    key={p.name || 'aucun'}
                    type="button"
                    whileTap={{ scale: 0.94 }}
                    aria-pressed={on}
                    onClick={() => setProject(p.name)}
                    className={cls('min-h-11 px-4 rounded-lg text-[15px] flex items-center gap-2 border transition-colors', on ? 'bg-btn text-btn-ink border-btn' : 'bg-card border-sep')}
                  >
                    {p.name && <span className="size-2 rounded-full" style={{ background: on ? 'var(--primary-foreground)' : p.color }} aria-hidden="true" />}
                    {p.name || 'Aucun'}
                  </motion.button>
                );
              })}
            </div>
          </fieldset>
        )}

        <motion.button type="submit" whileTap={{ scale: 0.97 }} disabled={!text.trim()} className="min-h-[50px] rounded-lg bg-btn text-btn-ink text-[17px] font-semibold disabled:opacity-40">
          {kind === 'task' ? 'Ajouter la tâche' : 'Ajouter la note'}
        </motion.button>
      </form>
    </Sheet>
  );
}
