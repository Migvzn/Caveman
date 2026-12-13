import { timingSafeEqual } from 'node:crypto';

/* Le serveur de Mig garde les clés (Claude, ElevenLabs). Il ne répond qu'au téléphone qui connaît le code d'accès
   (variable MIG_CODE sur Vercel, saisi une fois dans Mig › Réglages). Sans MIG_CODE, il refuse tout. */
export function allowed(req, res) {
  if (req.method !== 'POST') {
    res.status(405).json({ error: 'POST seulement' });
    return false;
  }
  const want = process.env.MIG_CODE || '';
  if (want.length < 8) {
    res.status(503).json({ error: 'Serveur non configuré : MIG_CODE manquant (8 caractères au moins).' });
    return false;
  }
  const got = String(req.headers['x-mig-code'] || '');
  const a = Buffer.from(got);
  const b = Buffer.from(want);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    res.status(401).json({ error: 'Code d’accès refusé' });
    return false;
  }
  return true;
}
