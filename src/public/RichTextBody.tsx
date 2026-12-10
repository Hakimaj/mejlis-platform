import type { ReactNode } from 'react';

function inlineContent(text: string): ReactNode[] {
  const output: ReactNode[] = [];
  const token = /(\*\*[^*]+\*\*|\[[^\]]+\]\(https?:\/\/[^)]+\))/g;
  let cursor = 0;
  for (const match of text.matchAll(token)) {
    const index = match.index ?? 0;
    if (index > cursor) output.push(text.slice(cursor, index));
    const value = match[0];
    if (value.startsWith('**')) {
      output.push(<strong key={`${index}-bold`}>{value.slice(2, -2)}</strong>);
    } else {
      const link = /^\[([^\]]+)\]\((https?:\/\/[^)]+)\)$/.exec(value);
      if (link) {
        output.push(<a key={`${index}-link`} href={link[2]} target="_blank" rel="noreferrer" className="text-primary underline">{link[1]}</a>);
      } else {
        output.push(value);
      }
    }
    cursor = index + value.length;
  }
  if (cursor < text.length) output.push(text.slice(cursor));
  return output;
}

export function RichTextBody({ value }: { value: string }) {
  const lines = value.split(/\r?\n/);
  return (
    <div className="space-y-3 leading-7">
      {lines.map((line, index) => {
        if (line.startsWith('## ')) return <h2 key={index} className="pt-2 text-xl font-semibold">{inlineContent(line.slice(3))}</h2>;
        if (line.startsWith('- ')) return <p key={index} className="pl-4 before:mr-2 before:content-['•']">{inlineContent(line.slice(2))}</p>;
        return line ? <p key={index}>{inlineContent(line)}</p> : <div key={index} aria-hidden="true" />;
      })}
    </div>
  );
}
