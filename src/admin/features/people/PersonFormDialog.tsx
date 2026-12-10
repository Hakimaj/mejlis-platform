import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { toast } from 'sonner';
import type { Person } from '@/types';
import { peopleApi } from '@/api/people';
import { usePeopleMutations } from '@/hooks/use-people-mutations';
import { useDebounce } from '@/hooks/use-debounce';
import { isValidEthiopianPhone, normalizePhone } from '@/lib/phone';
import { FieldError } from '@/components/common/FieldError';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface PersonFormDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  person?: Person;
}

export function PersonFormDialog({ open, onOpenChange, person }: PersonFormDialogProps) {
  const { t } = useTranslation();
  const isEdit = Boolean(person);
  const { createPerson, updatePerson } = usePeopleMutations(person?.id);
  const [photoUrl, setPhotoUrl] = useState<string | undefined>(person?.photoUrl);
  const [zoom, setZoom] = useState(1);
  const [duplicates, setDuplicates] = useState<Array<{ id: string; fullName: string }>>([]);

  const schema = useMemo(
    () =>
      z.object({
        fullName: z.string().min(2, t('people.errors.nameRequired')),
        phone: z
          .string()
          .optional()
          .refine((v) => !v || isValidEthiopianPhone(v), t('people.errors.invalidPhone')),
        email: z
          .string()
          .optional()
          .refine((v) => !v || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v), t('people.errors.invalidEmail')),
        isPublic: z.boolean(),
        notes: z.string().optional(),
      }),
    [t],
  );
  type FormValues = z.infer<typeof schema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      fullName: person?.fullName ?? '',
      phone: person?.phone ?? '',
      email: person?.email ?? '',
      isPublic: person?.isPublic ?? false,
      notes: person?.notes ?? '',
    },
  });

  useEffect(() => {
    if (open) {
      form.reset({
        fullName: person?.fullName ?? '',
        phone: person?.phone ?? '',
        email: person?.email ?? '',
        isPublic: person?.isPublic ?? false,
        notes: person?.notes ?? '',
      });
      setPhotoUrl(person?.photoUrl);
      setZoom(1);
    }
  }, [open, person, form]);

  const watchedName = useDebounce(form.watch('fullName'), 350);
  const watchedPhone = useDebounce(form.watch('phone') ?? '', 350);

  useEffect(() => {
    if (!open || (watchedName.trim().length < 2 && watchedPhone.trim().length < 5)) {
      setDuplicates([]);
      return;
    }
    void peopleApi
      .checkDuplicate({
        fullName: watchedName,
        phone: watchedPhone,
        excludeId: person?.id,
      })
      .then(setDuplicates)
      .catch(() => setDuplicates([]));
  }, [open, watchedName, watchedPhone, person?.id]);

  const handlePhoto = (file: File) => {
    const reader = new FileReader();
    reader.onload = () => setPhotoUrl(String(reader.result));
    reader.readAsDataURL(file);
  };

  const onSubmit = async (values: FormValues) => {
    const payload = {
      ...values,
      phone: values.phone ? normalizePhone(values.phone) ?? values.phone : undefined,
      photoUrl,
    };
    if (isEdit && person) {
      await updatePerson.mutateAsync({ id: person.id, input: payload });
      toast.success(t('people.updatedToast'));
    } else {
      await createPerson.mutateAsync(payload);
      toast.success(t('people.createdToast'));
    }
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{isEdit ? t('people.editTitle') : t('people.createTitle')}</DialogTitle>
        </DialogHeader>
        <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" noValidate>
          {duplicates.length > 0 && (
            <Alert variant="warning">
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription className="text-xs">
                {t('people.duplicateWarning', {
                  names: duplicates.map((d) => d.fullName).join(', '),
                })}
              </AlertDescription>
            </Alert>
          )}

          <div className="flex items-center gap-4">
            <div className="h-16 w-16 shrink-0 overflow-hidden rounded-full border bg-muted">
              {photoUrl ? (
                <img
                  src={photoUrl}
                  alt=""
                  className="h-full w-full object-cover"
                  style={{ transform: `scale(${zoom})` }}
                />
              ) : null}
            </div>
            <div className="space-y-1.5">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border px-3 py-1.5 text-xs font-medium hover:bg-muted">
                <Upload className="h-3.5 w-3.5" />
                {t('people.fields.uploadPhoto')}
                <input
                  type="file"
                  accept="image/*"
                  className="sr-only"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handlePhoto(f);
                  }}
                />
              </label>
              {photoUrl && (
                <input
                  type="range"
                  min={1}
                  max={2}
                  step={0.1}
                  value={zoom}
                  onChange={(e) => setZoom(Number(e.target.value))}
                  aria-label={t('people.fields.cropZoom')}
                  className="block w-32"
                />
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">{t('people.fields.fullName')}</label>
            <Input {...form.register('fullName')} />
            <FieldError message={form.formState.errors.fullName?.message} />
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">{t('people.fields.phone')}</label>
              <Input {...form.register('phone')} placeholder="0911234567" />
              <FieldError message={form.formState.errors.phone?.message} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('people.fields.email')}</label>
              <Input {...form.register('email')} type="email" />
              <FieldError message={form.formState.errors.email?.message} />
            </div>
          </div>

          <div className="flex items-start justify-between gap-3 rounded-lg border p-3">
            <div className="space-y-0.5">
              <p className="text-xs font-medium">{t('people.fields.isPublic')}</p>
              <p className="text-[11px] text-muted-foreground">{t('people.fields.isPublicHint')}</p>
            </div>
            <Switch
              checked={form.watch('isPublic')}
              onCheckedChange={(v) => form.setValue('isPublic', v)}
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium">{t('people.fields.notes')}</label>
            <Textarea {...form.register('notes')} rows={2} />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              {t('common.cancel')}
            </Button>
            <Button
              type="submit"
              disabled={createPerson.isPending || updatePerson.isPending}
            >
              {t('common.save')}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
