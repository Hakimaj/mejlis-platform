import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface KeyboardShortcutsDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function KeyboardShortcutsDialog({ open, onOpenChange }: KeyboardShortcutsDialogProps) {
  const { t } = useTranslation();
  const shortcuts = [
    { keys: 'Ctrl / Cmd + K', label: t('shortcuts.commandPalette') },
    { keys: '/', label: t('shortcuts.focusSearch') },
    { keys: 'N', label: t('shortcuts.newItem') },
    { keys: '?', label: t('shortcuts.help') },
  ];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-sm">
        <DialogHeader>
          <DialogTitle>{t('shortcuts.title')}</DialogTitle>
        </DialogHeader>
        <ul className="divide-y text-xs">
          {shortcuts.map((s) => (
            <li key={s.keys} className="flex items-center justify-between py-2.5">
              <span>{s.label}</span>
              <kbd className="rounded border bg-muted px-2 py-0.5 font-mono text-[11px]">{s.keys}</kbd>
            </li>
          ))}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
