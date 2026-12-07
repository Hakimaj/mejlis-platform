import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Bookmark, Check, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { safeJsonParse } from '@/lib/utils';

interface SavedView {
  id: string;
  name: string;
  query: string;
}

interface SavedViewsProps {
  storageKey: string;
}

function readViews(key: string): SavedView[] {
  return safeJsonParse<SavedView[]>(localStorage.getItem(key), []);
}

export function SavedViews({ storageKey }: SavedViewsProps) {
  const { t } = useTranslation();
  const [searchParams, setSearchParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [views, setViews] = useState<SavedView[]>(() => readViews(storageKey));

  const persist = (next: SavedView[]) => {
    setViews(next);
    localStorage.setItem(storageKey, JSON.stringify(next));
  };

  const saveCurrent = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    const view: SavedView = {
      id: `view-${Date.now()}`,
      name: trimmed,
      query: searchParams.toString(),
    };
    persist([view, ...views].slice(0, 12));
    setName('');
    toast.success(t('table.saved'));
  };

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="gap-1.5">
          <Bookmark className="h-4 w-4" />
          <span className="hidden xl:inline">{t('table.savedViews')}</span>
        </Button>
      </PopoverTrigger>
      <PopoverContent align="end" className="w-80 p-3">
        <h3 className="mb-2 text-sm font-semibold">{t('table.savedViews')}</h3>
        {views.length === 0 ? (
          <p className="mb-3 text-xs text-muted-foreground">{t('table.noSavedViews')}</p>
        ) : (
          <ul className="mb-3 max-h-52 space-y-1 overflow-y-auto">
            {views.map((view) => (
              <li key={view.id} className="flex items-center gap-1">
                <button
                  type="button"
                  className="flex min-w-0 flex-1 items-center gap-2 rounded-sm px-2 py-1.5 text-left text-sm hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  onClick={() => {
                    setSearchParams(new URLSearchParams(view.query), { replace: true });
                    setOpen(false);
                  }}
                >
                  <Check className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                  <span className="truncate">{view.name}</span>
                </button>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('table.deleteView')}
                  onClick={() => {
                    persist(views.filter((item) => item.id !== view.id));
                    toast.success(t('table.savedViewDeleted'));
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-muted-foreground" />
                </Button>
              </li>
            ))}
          </ul>
        )}
        <div className="space-y-2 border-t pt-3">
          <label htmlFor={`view-name-${storageKey}`} className="text-xs font-medium">
            {t('table.viewName')}
          </label>
          <Input
            id={`view-name-${storageKey}`}
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder={t('table.viewNamePlaceholder')}
            className="h-8 text-xs"
            onKeyDown={(event) => {
              if (event.key === 'Enter') saveCurrent();
            }}
          />
          <Button type="button" size="sm" className="w-full" onClick={saveCurrent} disabled={!name.trim()}>
            {t('table.saveView')}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
