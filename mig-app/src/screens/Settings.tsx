import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import { relTime } from '../lib/dates';
import { Card } from '../ui/bits';
import { getCode, setCode } from '../associe/code';
import { RefreshIcon } from '../ui/Icons';
import { Sheet } from '../ui/Sheet';
import { useVault } from '../vault/store';
import { useTheme } from '../lib/theme';

const DEFAULT = { owner: 'Migvzn', repo: 'coffre-obsidian', branch: 'main' };

export function Settings({ open, onClose }: { open: boolean; onClose: () => void }) {
  const v = useVault();
  const [theme, setTheme] = useTheme();
  const [owner, setOwner] = useState(v.conn?.owner ?? DEFAULT.owner);
  const [repo, setRepo] = useState(v.conn?.repo ?? DEFAULT.repo);
  const [branch, setBranch] = useState(v.conn?.branch ?? DEFAULT.branch);
  const [token, setToken] = useState('');
  const [busy, setBusy] = useState(false);
  const [code, setCodeText] = useState('');
  const [hasCode, setHasCode] = useState(() => !!getCode());

  useEffect(() => {
    if (open) {
      setToken('');
      setCodeText('');
      setHasCode(!!getCode());
    }
  }, [open]);

  const connect = async (e: React.FormEvent) => {
    e.preventDefault();
    const t = token.trim() || v.conn?.token || '';
    if (!t) return;
    setBusy(true);
    const ok = await v.connect({ owner: owner.trim(), repo: repo.trim(), branch: branch.trim() || 'main', token: t });
    setBusy(false);
    if (ok) onClose();
  };

  const field = 'h-11 w-full bg-transparent text-[17px] outline-none placeholder:text-sub';
  const row = 'flex items-center gap-3 px-4 min-h-[50px] border-t border-sep first:border-t-0';
  const lab = 'w-[104px] shrink-0 text-[15px]';

  return (
    <Sheet open={open} onClose={onClose} title="Réglages" tall>
      <div className="flex flex-col gap-6">
        <form onSubmit={connect} className="flex flex-col gap-2">
          <h3 className="m-0 text-[13px] leading-[18px] font-semibold uppercase tracking-[.04em] text-sub">Coffre Obsidian sur GitHub</h3>
          <Card className="overflow-hidden">
            <div className={row}>
              <label htmlFor="r-owner" className={lab}>Compte</label>
              <input id="r-owner" value={owner} onChange={(e) => setOwner(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} className={field} />
            </div>
            <div className={row}>
              <label htmlFor="r-repo" className={lab}>Dépôt</label>
              <input id="r-repo" value={repo} onChange={(e) => setRepo(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} className={field} />
            </div>
            <div className={row}>
              <label htmlFor="r-branch" className={lab}>Branche</label>
              <input id="r-branch" value={branch} onChange={(e) => setBranch(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} className={field} />
            </div>
            <div className={row}>
              <label htmlFor="r-token" className={lab}>Jeton</label>
              <input
                id="r-token"
                type="password"
                value={token}
                onChange={(e) => setToken(e.target.value)}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                autoComplete="off"
                className={field}
                placeholder={v.conn ? 'déjà enregistré' : 'github_pat_…'}
              />
            </div>
          </Card>
          <motion.button type="submit" whileTap={{ scale: 0.97 }} disabled={busy || (!token.trim() && !v.conn)} className="mt-2 min-h-[50px] rounded-lg bg-btn text-btn-ink text-[17px] font-semibold disabled:opacity-40">
            {busy ? 'Connexion…' : v.conn ? 'Enregistrer' : 'Connecter mon coffre'}
          </motion.button>
          <p className="m-0 text-[13px] leading-[18px] text-sub">
            Le jeton reste sur cet iPhone. Crée-le sur{' '}
            <a className="text-accent underline" href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noreferrer">
              github.com › Fine-grained token
            </a>{' '}
            : accès au seul dépôt « coffre-obsidian », permission <strong>Contents : Read and write</strong>.
          </p>
        </form>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            setCode(code.trim());
            setHasCode(!!code.trim());
            setCodeText('');
            v.notify(code.trim() ? 'Code de l’associé enregistré' : 'Code de l’associé effacé');
          }}
          className="flex flex-col gap-2"
        >
          <h3 className="m-0 text-[13px] leading-[18px] font-semibold uppercase tracking-[.04em] text-sub">Associé (Claude et voix)</h3>
          <Card className="overflow-hidden">
            <div className={row}>
              <label htmlFor="r-code" className={lab}>Code d’accès</label>
              <input id="r-code" type="password" value={code} onChange={(e) => setCodeText(e.target.value)} autoCapitalize="off" autoCorrect="off" spellCheck={false} autoComplete="off" className={field} placeholder={hasCode ? 'déjà enregistré' : 'le code MIG_CODE'} />
            </div>
          </Card>
          <motion.button type="submit" whileTap={{ scale: 0.97 }} disabled={!code.trim() && !hasCode} className="mt-2 min-h-[50px] rounded-lg bg-btn text-btn-ink text-[17px] font-semibold disabled:opacity-40">
            {code.trim() || !hasCode ? 'Enregistrer le code' : 'Effacer le code'}
          </motion.button>
          <p className="m-0 text-[13px] leading-[18px] text-sub">
            Le même code que la variable <strong>MIG_CODE</strong> du projet Vercel. Sans lui, l’associé reste en mode démo : entretien à questions fixes et voix de l’iPhone.
          </p>
        </form>

        <div className="flex flex-col gap-2">
          <h3 className="m-0 text-[13px] leading-[18px] font-semibold uppercase tracking-[.04em] text-sub">Apparence</h3>
          <div role="group" aria-label="Apparence" className="grid grid-cols-2 gap-1 rounded-lg bg-fill p-1">
            {(['dark', 'light'] as const).map((t) => (
              <button key={t} type="button" aria-pressed={theme === t} onClick={() => setTheme(t)} className={`min-h-11 rounded-md text-[15px] font-semibold transition-colors ${theme === t ? 'bg-btn text-btn-ink' : 'text-ink'}`}>
                {t === 'dark' ? 'Sombre' : 'Clair'}
              </button>
            ))}
          </div>
        </div>

        {v.conn && (
          <div className="flex flex-col gap-2">
            <h3 className="m-0 text-[13px] leading-[18px] font-semibold uppercase tracking-[.04em] text-sub">Synchronisation</h3>
            <Card className="overflow-hidden">
              <button type="button" onClick={() => v.refresh()} className="w-full flex items-center gap-3 px-4 min-h-[50px] text-left">
                <motion.span className="text-accent" animate={v.syncing ? { rotate: 360 } : { rotate: 0 }} transition={v.syncing ? { repeat: Infinity, duration: 0.9, ease: 'linear' } : { duration: 0 }}>
                  <RefreshIcon size={20} />
                </motion.span>
                <span className="flex-1 text-[17px] text-accent">Synchroniser maintenant</span>
                <span className="text-[13px] text-sub">{relTime(v.snap.loadedAt)}</span>
              </button>
              <button type="button" onClick={() => v.disconnect()} className="w-full px-4 min-h-[50px] text-left text-[17px] text-danger border-t border-sep">
                Déconnecter et revenir à l’exemple
              </button>
            </Card>
            {v.error && <p className="m-0 text-[13px] text-danger">{v.error}</p>}
          </div>
        )}

        <p className="m-0 text-[12px] leading-4 text-sub text-center">Mig · étape 2 · l’associé · lit et écrit ton coffre via GitHub</p>
      </div>
    </Sheet>
  );
}
