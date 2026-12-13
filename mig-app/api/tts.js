import { allowed } from './_auth.js';

/* Voix ElevenLabs : renvoie le son (mp3 en base64) et l'heure de chaque lettre, pour que la bouche suive. */
const VOICE = process.env.ELEVENLABS_VOICE_ID || 'JBFqnCBsd6RMkjVDRZzb';
const MODEL = process.env.ELEVENLABS_MODEL || 'eleven_flash_v2_5';

export default async function handler(req, res) {
  if (!allowed(req, res)) return;
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    res.status(503).json({ error: 'Serveur non configuré : ELEVENLABS_API_KEY manquant.' });
    return;
  }
  const body = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
  const text = String(body.text || '').replace(/\s+/g, ' ').trim().slice(0, 1500);
  if (!text) {
    res.status(400).json({ error: 'Texte vide' });
    return;
  }
  try {
    const r = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${encodeURIComponent(VOICE)}/with-timestamps?output_format=mp3_44100_128`, {
      method: 'POST',
      headers: { 'xi-api-key': key, 'content-type': 'application/json' },
      body: JSON.stringify({ text, model_id: MODEL, language_code: 'fr', voice_settings: { stability: 0.5, similarity_boost: 0.8, style: 0.25, speed: 1.05 } }),
    });
    if (!r.ok) {
      res.status(r.status === 401 ? 503 : 502).json({ error: `ElevenLabs a répondu ${r.status}` });
      return;
    }
    const data = await r.json();
    const al = data.alignment || data.normalized_alignment || {};
    res.status(200).json({
      audio: data.audio_base64,
      chars: al.characters || [],
      starts: al.character_start_times_seconds || [],
      ends: al.character_end_times_seconds || [],
    });
  } catch {
    res.status(502).json({ error: 'ElevenLabs injoignable' });
  }
}
