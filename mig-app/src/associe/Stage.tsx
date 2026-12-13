import { useEffect, useRef, type RefObject } from 'react';
import { AssocieHead, type Emotion, type Mouth } from './head';

/* Le cadre 3D de l'associé. Le regard suit le doigt (ou la souris) ; la boucle s'arrête quand l'app est en arrière-plan. */
export function Stage({
  emotion,
  mouth,
  compact,
  className,
  headRef,
}: {
  emotion: Emotion;
  mouth?: () => Mouth | null;
  compact?: boolean;
  className?: string;
  headRef?: RefObject<AssocieHead | null>;
}) {
  const box = useRef<HTMLDivElement>(null);
  const head = useRef<AssocieHead | null>(null);
  const mouthFn = useRef(mouth);
  mouthFn.current = mouth;

  useEffect(() => {
    const host = box.current;
    if (!host) return;
    /* Un canevas neuf à chaque montage : un contexte 3D libéré ne se rouvre pas sur le même canevas. */
    const el = document.createElement('canvas');
    el.style.cssText = 'display:block;width:100%;height:100%';
    host.appendChild(el);
    let h: AssocieHead;
    try {
      const calm = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      h = new AssocieHead(el, { compact, calm });
    } catch {
      el.remove();
      return;
    }
    head.current = h;
    if (headRef) headRef.current = h;
    h.mouthSource = () => mouthFn.current?.() ?? null;

    const fit = () => {
      const r = el.getBoundingClientRect();
      if (r.width > 0 && r.height > 0) h.resize(r.width, r.height);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(el);

    const point = (e: PointerEvent) => {
      const r = el.getBoundingClientRect();
      const x = (e.clientX - (r.left + r.width / 2)) / (window.innerWidth / 2);
      const y = -(e.clientY - (r.top + r.height * 0.4)) / (window.innerHeight / 2);
      h.lookAt(x, y);
    };
    const leave = () => h.lookAt(0, 0);
    window.addEventListener('pointermove', point, { passive: true });
    window.addEventListener('pointerdown', point, { passive: true });
    window.addEventListener('pointerup', leave, { passive: true });

    const vis = () => (document.hidden ? h.stop() : h.start());
    document.addEventListener('visibilitychange', vis);
    vis();

    return () => {
      ro.disconnect();
      window.removeEventListener('pointermove', point);
      window.removeEventListener('pointerdown', point);
      window.removeEventListener('pointerup', leave);
      document.removeEventListener('visibilitychange', vis);
      h.dispose();
      el.remove();
      head.current = null;
      if (headRef) headRef.current = null;
    };
  }, [compact, headRef]);

  useEffect(() => {
    head.current?.setEmotion(emotion);
  }, [emotion]);

  return <div ref={box} className={className} aria-hidden="true" />;
}
