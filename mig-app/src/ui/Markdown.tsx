import type { ReactNode } from 'react';
import { splitFrontmatter } from '../vault/parse';

/* Lecteur Markdown minimal, sans HTML brut : titres, listes, cases, citations, gras, italique, liens [[…]] */

function inline(text: string, key: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = /(\*\*[^*]+\*\*|\*[^*]+\*|`[^`]+`|\[\[[^\]]+\]\]|\[[^\]]+\]\([^)]+\))/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let i = 0;
  while ((m = re.exec(text))) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const t = m[0];
    const k = `${key}-${i++}`;
    if (t.startsWith('**')) out.push(<strong key={k}>{t.slice(2, -2)}</strong>);
    else if (t.startsWith('`')) out.push(<code key={k} className="px-1 rounded bg-fill text-[0.92em]">{t.slice(1, -1)}</code>);
    else if (t.startsWith('[[')) {
      const [target, alias] = t.slice(2, -2).split('|');
      out.push(<span key={k} className="text-accent">{(alias || target.split('/').pop() || '').split('#')[0]}</span>);
    } else if (t.startsWith('[')) out.push(<span key={k} className="text-accent">{t.slice(1, t.indexOf(']'))}</span>);
    else out.push(<em key={k}>{t.slice(1, -1)}</em>);
    last = m.index + t.length;
  }
  if (last < text.length) out.push(text.slice(last));
  return out;
}

export function Markdown({ text }: { text: string }) {
  const { body } = splitFrontmatter(text);
  const blocks: ReactNode[] = [];
  body.split('\n').forEach((line, i) => {
    const k = String(i);
    const h = /^(#{1,6})\s+(.*)$/.exec(line);
    const task = /^\s*[-*+]\s+\[([ xX])\]\s+(.*)$/.exec(line);
    const li = /^\s*[-*+]\s+(.*)$/.exec(line);
    const ol = /^\s*\d+[.)]\s+(.*)$/.exec(line);
    if (h) {
      const size = h[1].length === 1 ? 'text-[22px] leading-7' : h[1].length === 2 ? 'text-[19px] leading-6' : 'text-[17px] leading-6';
      blocks.push(<p key={k} className={`m-0 mt-3 font-bold ${size}`}>{inline(h[2], k)}</p>);
    } else if (task) {
      blocks.push(
        <p key={k} className="m-0 flex gap-2 items-start text-[17px] leading-6">
          <span aria-hidden="true" className={`mt-[3px] size-[18px] shrink-0 rounded-full border-2 ${task[1] !== ' ' ? 'bg-btn border-btn' : 'border-ring'}`} />
          <span className={task[1] !== ' ' ? 'line-through text-sub' : ''}>{inline(task[2], k)}</span>
          <span className="sr-only">{task[1] !== ' ' ? '(fait)' : '(à faire)'}</span>
        </p>,
      );
    } else if (li || ol) {
      blocks.push(
        <p key={k} className="m-0 flex gap-2 text-[17px] leading-6">
          <span aria-hidden="true" className="text-sub">•</span>
          <span>{inline((li || ol)![1], k)}</span>
        </p>,
      );
    } else if (line.startsWith('>')) {
      blocks.push(<p key={k} className="m-0 pl-3 border-l-[3px] border-track text-sub text-[17px] leading-6">{inline(line.replace(/^>\s?/, ''), k)}</p>);
    } else if (line.trim() === '') {
      blocks.push(<div key={k} className="h-2" />);
    } else {
      blocks.push(<p key={k} className="m-0 text-[17px] leading-6">{inline(line, k)}</p>);
    }
  });
  return <div className="flex flex-col gap-1 break-words">{blocks}</div>;
}
