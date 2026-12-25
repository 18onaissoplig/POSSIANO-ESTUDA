import { useMemo } from 'react';
import katex from 'katex';
import 'katex/dist/katex.min.css';

interface MathTextProps {
  text: string;
  className?: string;
}

interface Segment {
  type: 'text' | 'inline' | 'display';
  content: string;
}

function tokenizeMath(input: string): Segment[] {
  const segments: Segment[] = [];
  let i = 0;

  while (i < input.length) {
    // Check display math $$...$$
    if (input[i] === '$' && input[i + 1] === '$') {
      const end = input.indexOf('$$', i + 2);
      if (end !== -1) {
        segments.push({ type: 'display', content: input.slice(i + 2, end) });
        i = end + 2;
        continue;
      }
    }

    // Check inline math $...$
    if (input[i] === '$') {
      const end = input.indexOf('$', i + 1);
      if (end !== -1) {
        segments.push({ type: 'inline', content: input.slice(i + 1, end) });
        i = end + 1;
        continue;
      }
    }

    // Consume plain text until next $
    const next = input.indexOf('$', i);
    if (next === -1) {
      segments.push({ type: 'text', content: input.slice(i) });
      break;
    }
    segments.push({ type: 'text', content: input.slice(i, next) });
    i = next;
  }

  return segments;
}

export function MathText({ text, className = '' }: MathTextProps) {
  const rendered = useMemo(() => {
    const segments = tokenizeMath(text || '');
    return segments.map((seg, idx) => {
      if (seg.type === 'text') {
        return <span key={idx}>{seg.content}</span>;
      }
      try {
        const html = katex.renderToString(seg.content, {
          displayMode: seg.type === 'display',
          throwOnError: false,
          strict: 'ignore',
          trust: false,
        });
        if (seg.type === 'display') {
          return (
            <span
              key={idx}
              className="block my-2 overflow-x-auto"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          );
        }
        return (
          <span
            key={idx}
            className="inline-block align-baseline"
            dangerouslySetInnerHTML={{ __html: html }}
          />
        );
      } catch {
        return <span key={idx}>{seg.content}</span>;
      }
    });
  }, [text]);

  return <span className={className}>{rendered}</span>;
}
