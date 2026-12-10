import { useCallback, useEffect, useRef, useState } from 'react';

/* Dictée avec la reconnaissance vocale de Safari (iOS 14.5 et plus). Si elle manque ou refuse,
   le micro du clavier de l'iPhone reste toujours possible. */

type Rec = {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((e: { resultIndex: number; results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
};

function recognizer(): (new () => Rec) | undefined {
  const w = window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec };
  return w.SpeechRecognition || w.webkitSpeechRecognition;
}

export function useDictation(onText: (text: string, final: boolean) => void) {
  const ref = useRef<Rec | null>(null);
  const cb = useRef(onText);
  cb.current = onText;
  const [listening, setListening] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const supported = typeof window !== 'undefined' && !!recognizer();

  const start = useCallback(() => {
    const R = recognizer();
    if (!R) {
      setError('La dictée n’est pas disponible ici : utilise le micro du clavier.');
      return;
    }
    try {
      ref.current?.abort();
      const r = new R();
      r.lang = 'fr-FR';
      r.interimResults = true;
      r.continuous = false;
      r.onresult = (e) => {
        let text = '';
        let final = false;
        for (let i = e.resultIndex; i < e.results.length; i++) {
          text += e.results[i][0].transcript;
          final = e.results[i].isFinal;
        }
        cb.current(text, final);
      };
      r.onerror = (e) => {
        setError(e.error === 'not-allowed' || e.error === 'service-not-allowed' ? 'Micro refusé : autorise-le pour cette app dans les réglages de l’iPhone.' : e.error === 'no-speech' ? 'Je n’ai rien entendu.' : 'La dictée s’est arrêtée.');
        setListening(false);
      };
      r.onend = () => setListening(false);
      r.start();
      ref.current = r;
      setListening(true);
      setError(null);
    } catch {
      setError('La dictée n’a pas pu démarrer : touche à nouveau le micro.');
      setListening(false);
    }
  }, []);

  const stop = useCallback(() => ref.current?.stop(), []);
  useEffect(() => () => ref.current?.abort(), []);

  return { supported, listening, error, start, stop };
}
