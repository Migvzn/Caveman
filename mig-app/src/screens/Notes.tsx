import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { longDay } from '../lib/dates';
import { Card, Segmented, itemVariants, listVariants } from '../ui/bits';
import { ChevronRight } from '../ui/Icons';
import { Markdown } from '../ui/Markdown';
import { Sheet } from '../ui/Sheet';
import { errorText } from '../vault/github';
import { useVault } from '../vault/store';
import type { NoteRef } from '../vault/types';
import { useProjects } from './useProjects';

type Seg = 'inbox' | 'journal' | 'projets';

export function Notes() {
  const v = useVault();
  const { all } = useProjects();
  const [seg, setSeg] = useState<Seg>('inbox');
  const [open, setOpen] = useState<NoteRef | null>(null);

  const rows: { ref: NoteRef; title: string; sub?: string }[] =
    seg === 'inbox'
      ? [...v.snap.inbox].sort((a, b) => b.name.localeCompare(a.name, 'fr')).map((ref) => ({ ref, title: ref.name }))
      : seg === 'journal'
        ? [...v.snap.journal].sort((a, b) => (a.name < b.name ? 1 : -1)).map((ref) => ({ ref, title: longDay(ref.name), sub: ref.name }))
        : all.map((p) => ({ ref: { path: p.path, name: p.name, sha: '' }, title: p.name, sub: [p.statut, p.domaine].filter(Boolean).join(' · ') }));

  return (
    <div className="flex flex-col gap-5 px-5">
      <header className="pt-[max(env(safe-area-inset-top),20px)]">
        <h1 className="m-0 pt-4 text-[34px] leading-[41px] font-bold tracking-[-0.4px]">Notes</h1>
      </header>
      <Segmented
        id="notes"
        label="Catégorie de notes"
        value={seg}
        onChange={setSeg}
        options={[
          { value: 'inbox', label: 'Boîte' },
          { value: 'journal', label: 'Journal' },
          { value: 'projets', label: 'Projets' },
        ]}
      />
      {rows.length ? (
        <motion.ul key={seg} variants={listVariants} initial="hidden" animate="show" className="m-0 p-0 list-none bg-card rounded-[14px] overflow-hidden">
          {rows.map((r) => (
            <motion.li key={r.ref.path} variants={itemVariants} className="border-t border-sep first:border-t-0">
              <button type="button" onClick={() => setOpen(r.ref)} className="w-full min-h-[52px] flex items-center gap-3 px-4 py-2.5 text-left">
                <span className="flex-1 min-w-0">
                  <span className="block text-[17px] leading-[22px] truncate">{r.title}</span>
                  {r.sub && <span className="block text-[13px] leading-[18px] text-sub first-letter:uppercase">{r.sub}</span>}
                </span>
                <span className="text-sub">
                  <ChevronRight size={16} />
                </span>
              </button>
            </motion.li>
          ))}
        </motion.ul>
      ) : (
        <Card className="p-4 text-[15px] leading-5 text-sub">
          {seg === 'inbox' ? 'La boîte de réception est vide. Une note ajoutée avec + arrive ici.' : seg === 'journal' ? 'Pas encore de note de journal (dossier 50 Journal).' : 'Pas de note projet (type: projet).'}
        </Card>
      )}
      <NoteReader note={open} onClose={() => setOpen(null)} />
    </div>
  );
}

function NoteReader({ note, onClose }: { note: NoteRef | null; onClose: () => void }) {
  const v = useVault();
  const [text, setText] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);
  useEffect(() => {
    if (!note) return;
    let alive = true;
    setText(null);
    setErr(null);
    v.readNote(note).then(
      (t) => alive && setText(t),
      (e) => alive && setErr(errorText(e)),
    );
    return () => {
      alive = false;
    };
  }, [note, v]);
  return (
    <Sheet open={!!note} onClose={onClose} title={note?.name ?? ''} tall>
      {err ? (
        <p className="text-danger text-[15px]">{err}</p>
      ) : text == null ? (
        <div className="flex flex-col gap-2.5" aria-label="Chargement">
          {[80, 95, 60, 88].map((w, i) => (
            <motion.div key={i} className="h-4 rounded bg-fill" style={{ width: `${w}%` }} animate={{ opacity: [0.5, 1, 0.5] }} transition={{ duration: 1.2, repeat: Infinity, delay: i * 0.1 }} />
          ))}
        </div>
      ) : (
        <Markdown text={text} />
      )}
    </Sheet>
  );
}
