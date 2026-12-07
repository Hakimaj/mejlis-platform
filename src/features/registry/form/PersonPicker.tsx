import { useState } from 'react';
import { Plus, Trash2, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { usePeople } from '@/hooks/use-api-queries';
import { usePeopleMutations } from '@/hooks/use-people-mutations';
import { isValidEthiopianPhone, normalizePhone } from '@/lib/phone';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

export interface LeadershipEntry {
  personId: string;
  title: string;
}

interface PersonPickerProps {
  value: LeadershipEntry[];
  onChange: (next: LeadershipEntry[]) => void;
}

const LEADERSHIP_TITLES = ['ኢማም', 'የኮሚቴ ሰብሳቢ', 'የግንኙነት ሰው', 'ጸሐፊ', 'ገንዘብ ያዥ'];

export function PersonPicker({ value, onChange }: PersonPickerProps) {
  const { t } = useTranslation();
  const { data } = usePeople({ pageSize: 100 });
  const { createPerson } = usePeopleMutations();
  const people = data?.items ?? [];

  const [selectedPersonId, setSelectedPersonId] = useState('');
  const [selectedTitle, setSelectedTitle] = useState(LEADERSHIP_TITLES[0]);
  const [inlineOpen, setInlineOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newPhone, setNewPhone] = useState('');

  const addEntry = () => {
    if (!selectedPersonId) return;
    if (value.some((v) => v.personId === selectedPersonId && v.title === selectedTitle)) return;
    onChange([...value, { personId: selectedPersonId, title: selectedTitle }]);
    setSelectedPersonId('');
  };

  const handleCreatePerson = async () => {
    if (!newName.trim()) return;
    if (newPhone.trim() && !isValidEthiopianPhone(newPhone.trim())) {
      toast.error(t('people.errors.invalidPhone'));
      return;
    }
    const created = await createPerson.mutateAsync({
      fullName: newName.trim(),
      phone: newPhone.trim() ? normalizePhone(newPhone.trim()) ?? undefined : undefined,
      isPublic: false,
    });
    onChange([...value, { personId: created.id, title: selectedTitle }]);
    setNewName('');
    setNewPhone('');
    setInlineOpen(false);
    toast.success(t('people.createdToast'));
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Select value={selectedPersonId} onValueChange={setSelectedPersonId}>
          <SelectTrigger className="w-60">
            <SelectValue placeholder={t('registry.form.selectPerson')} />
          </SelectTrigger>
          <SelectContent>
            {people.map((person) => (
              <SelectItem key={person.id} value={person.id}>
                {person.fullName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={selectedTitle} onValueChange={setSelectedTitle}>
          <SelectTrigger className="w-44">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {LEADERSHIP_TITLES.map((title) => (
              <SelectItem key={title} value={title}>
                {title}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Button type="button" variant="outline" size="sm" onClick={addEntry} disabled={!selectedPersonId}>
          <Plus className="h-4 w-4" />
          {t('common.add')}
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={() => setInlineOpen(true)}>
          <UserPlus className="h-4 w-4" />
          {t('registry.form.createPersonInline')}
        </Button>
      </div>

      {value.length > 0 && (
        <ul className="divide-y rounded-md border">
          {value.map((entry, idx) => {
            const person = people.find((p) => p.id === entry.personId);
            return (
              <li key={`${entry.personId}-${idx}`} className="flex items-center justify-between gap-2 px-3 py-2 text-sm">
                <span>
                  <strong>{person?.fullName ?? entry.personId}</strong> ·{' '}
                  <span className="text-muted-foreground">{entry.title}</span>
                </span>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t('common.delete')}
                  onClick={() => onChange(value.filter((_, i) => i !== idx))}
                >
                  <Trash2 className="h-4 w-4 text-muted-foreground" />
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      <Dialog open={inlineOpen} onOpenChange={setInlineOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('registry.form.createPersonInline')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium">{t('people.fields.fullName')}</label>
              <Input value={newName} onChange={(e) => setNewName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('people.fields.phone')}</label>
              <Input
                value={newPhone}
                onChange={(e) => setNewPhone(e.target.value)}
                placeholder="0911234567"
              />
            </div>
          </div>
          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => setInlineOpen(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              type="button"
              onClick={() => void handleCreatePerson()}
              disabled={!newName.trim() || createPerson.isPending}
            >
              {t('common.save')}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
