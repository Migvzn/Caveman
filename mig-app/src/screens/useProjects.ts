import { useMemo } from 'react';
import { projectsView } from '../vault/model';
import { useVault } from '../vault/store';

export function useProjects() {
  const v = useVault();
  return useMemo(() => {
    const all = projectsView(v.snap.projects, v.weeks);
    const byName = new Map(all.map((p) => [p.name.toLowerCase(), p.color] as const));
    const colorFor = (name: string) => byName.get(name.toLowerCase()) ?? 'var(--app-sub)';
    return { all, active: all.filter((p) => p.statut === 'actif'), colorFor };
  }, [v.snap.projects, v.weeks]);
}
