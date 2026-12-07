import { useRef } from 'react';
import { Bold, Heading2, Link as LinkIcon, List } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';

interface SimpleRichEditorProps {
  value: string;
  onChange: (next: string) => void;
  rows?: number;
}

export function SimpleRichEditor({ value, onChange, rows = 5 }: SimpleRichEditorProps) {
  const ref = useRef<HTMLTextAreaElement>(null);

  const wrap = (prefix: string, suffix = '') => {
    const el = ref.current;
    if (!el) return;
    const start = el.selectionStart;
    const end = el.selectionEnd;
    const selected = value.slice(start, end) || 'text';
    const next = `${value.slice(0, start)}${prefix}${selected}${suffix}${value.slice(end)}`;
    onChange(next);
  };

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap gap-1 rounded-md border bg-muted/40 p-1">
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => wrap('**', '**')} aria-label="Bold">
          <Bold className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => wrap('## ', '')} aria-label="Heading">
          <Heading2 className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => wrap('- ', '')} aria-label="List">
          <List className="h-3.5 w-3.5" />
        </Button>
        <Button type="button" variant="ghost" size="icon-sm" onClick={() => wrap('[', '](https://)')} aria-label="Link">
          <LinkIcon className="h-3.5 w-3.5" />
        </Button>
      </div>
      <Textarea
        ref={ref}
        rows={rows}
        value={value}
        onChange={(e) => onChange(e.target.value)}
      />
    </div>
  );
}
