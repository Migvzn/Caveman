import type { Conn } from './types';

/* Le coffre vit dans un dépôt GitHub privé, synchronisé par le plugin Obsidian Git du Mac.
   L'app le lit et l'écrit avec l'API GitHub et un jeton limité à ce dépôt, gardé sur l'iPhone. */

export class GhError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

const API = 'https://api.github.com';
const enc = (p: string) => p.split('/').map(encodeURIComponent).join('/');
const repoPath = (c: Conn) => `/repos/${encodeURIComponent(c.owner)}/${encodeURIComponent(c.repo)}`;

async function call<T>(c: Conn, path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(API + path, {
      ...init,
      cache: 'no-store',
      headers: {
        Accept: 'application/vnd.github+json',
        Authorization: `Bearer ${c.token}`,
        'X-GitHub-Api-Version': '2022-11-28',
        ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      },
    });
  } catch {
    throw new GhError(0, 'Hors connexion');
  }
  if (!res.ok) {
    let msg = res.statusText;
    try {
      msg = ((await res.json()) as { message?: string }).message || msg;
    } catch {
      /* corps vide */
    }
    throw new GhError(res.status, msg);
  }
  return (await res.json()) as T;
}

export function b64ToUtf8(b64: string) {
  const bin = atob(b64.replace(/\s/g, ''));
  const bytes = Uint8Array.from(bin, (ch) => ch.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

export function utf8ToB64(s: string) {
  const bytes = new TextEncoder().encode(s);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}

export type TreeEntry = { path: string; type: 'blob' | 'tree' | 'commit'; sha: string };

/** Tous les fichiers du dépôt en un appel ; un dépôt encore vide rend une liste vide */
export async function listTree(c: Conn): Promise<TreeEntry[]> {
  try {
    const r = await call<{ tree: TreeEntry[] }>(c, `${repoPath(c)}/git/trees/${encodeURIComponent(c.branch)}?recursive=1`);
    return r.tree;
  } catch (e) {
    if (e instanceof GhError && e.status === 409) return [];
    throw e;
  }
}

export async function getBlob(c: Conn, sha: string) {
  const r = await call<{ content: string }>(c, `${repoPath(c)}/git/blobs/${sha}`);
  return b64ToUtf8(r.content);
}

export async function getFile(c: Conn, path: string): Promise<{ text: string; sha: string } | null> {
  try {
    const r = await call<{ content: string; sha: string }>(c, `${repoPath(c)}/contents/${enc(path)}?ref=${encodeURIComponent(c.branch)}`);
    return { text: b64ToUtf8(r.content), sha: r.sha };
  } catch (e) {
    if (e instanceof GhError && e.status === 404) return null;
    throw e;
  }
}

/** Écrit un fichier (un commit) ; sha = celui lu juste avant, ou null pour un nouveau fichier */
export async function putFile(c: Conn, path: string, text: string, sha: string | null, message: string) {
  const r = await call<{ content: { sha: string } }>(c, `${repoPath(c)}/contents/${enc(path)}`, {
    method: 'PUT',
    body: JSON.stringify({ message, content: utf8ToB64(text), branch: c.branch, ...(sha ? { sha } : {}) }),
  });
  return r.content.sha;
}

export function errorText(e: unknown) {
  if (e instanceof GhError) {
    if (e.status === 0) return 'Hors connexion : tu vois la dernière version enregistrée.';
    if (e.status === 401) return 'GitHub refuse le jeton. Vérifie-le dans Réglages.';
    if (e.status === 403) return 'Le jeton n’a pas le droit d’écrire dans ce dépôt (permission Contents).';
    if (e.status === 404) return 'Dépôt ou branche introuvable. Vérifie le nom dans Réglages.';
    if (e.status === 409) return 'Le fichier a changé entre-temps. Réessaie.';
    return `GitHub : ${e.message}`;
  }
  return e instanceof Error ? e.message : 'Erreur inattendue';
}
