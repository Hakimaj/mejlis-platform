import { useEffect, useMemo, useState } from 'react';
import { useBlocker, useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { ArrowLeft, CheckCircle2, Info, Save, Send, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { DocumentKind, InstitutionStatus, LandStatus } from '@/types';
import type { DuplicateMatch } from '@/types/api';
import { institutionsApi } from '@/api/institutions';
import {
  useCities,
  useInstitutionDetail,
  useInstitutions,
  useSubCities,
  useZones,
} from '@/hooks/use-api-queries';
import { useInstitutionMutations } from '@/hooks/use-registry-mutations';
import { usePermissions } from '@/hooks/use-permissions';
import { useDebounce } from '@/hooks/use-debounce';
import { ethiopianToGregorian, gregorianYearToEthiopian } from '@/lib/calendar';
import { computeInstitutionCompleteness } from '@/lib/completeness';
import { isValidEthiopianPhone, normalizePhone } from '@/lib/phone';
import { cn, safeJsonParse } from '@/lib/utils';
import { PageHeader } from '@/components/common/PageHeader';
import { FormSection } from '@/components/common/FormSection';
import { FieldError } from '@/components/common/FieldError';
import { FileUploader } from '@/components/common/FileUploader';
import { ConfirmDialog } from '@/components/common/ConfirmDialog';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { MapPicker } from '@/components/common/map/MapPicker';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { NotFoundPage } from '@/features/errors/NotFoundPage';
import { CompletenessRing } from './CompletenessRing';
import { DuplicateWarningCard } from './form/DuplicateWarningCard';
import { PersonPicker, type LeadershipEntry } from './form/PersonPicker';
import { getRegistryConfig } from './registryConfig';

const LAND_STATUSES: LandStatus[] = ['has_map', 'no_map', 'waqf', 'purchased', 'rented', 'other'];
const STATUSES: InstitutionStatus[] = [
  'active',
  'inactive',
  'under_construction',
  'disputed',
  'ordered_to_demolish',
];
const DOC_KINDS: DocumentKind[] = ['deed_map', 'photo', 'letter', 'other'];

export default function RegistryFormPage() {
  const { type: slug, id } = useParams();
  const isEdit = Boolean(id);
  const config = getRegistryConfig(slug);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const { can } = usePermissions();
  const locale = i18n.language === 'en' ? 'en' : 'am';

  const { data: detail, isLoading } = useInstitutionDetail(id);
  const { data: zones = [] } = useZones();
  const { data: parentList } = useInstitutions(
    { type: 'masjid', pageSize: 100 },
    Boolean(config?.supportsParent),
  );
  const { create, update, uploadDoc, verifyDoc, deleteDoc } = useInstitutionMutations(id);

  const schema = useMemo(
    () =>
      z.object({
        nameAm: z.string().min(2, t('registry.errors.nameRequired')),
        nameEn: z.string().optional(),
        parentInstitutionId: z.string().optional(),
        zoneId: z.string().min(1, t('registry.errors.zoneRequired')),
        cityId: z.string().min(1, t('registry.errors.cityRequired')),
        subCityId: z.string().optional(),
        kebele: z.string().optional(),
        lat: z.number().optional(),
        lng: z.number().optional(),
        areaSqm: z.number().positive(t('registry.errors.areaPositive')).optional(),
        yearFounded: z.number().int().min(1800).max(2100).optional(),
        landStatus: z.enum(['has_map', 'no_map', 'waqf', 'purchased', 'rented', 'other']),
        status: z.enum([
          'active',
          'inactive',
          'ordered_to_demolish',
          'under_construction',
          'disputed',
        ]),
        managerName: z.string().optional(),
        managerPhone: z
          .string()
          .optional()
          .refine((v) => !v || isValidEthiopianPhone(v), t('people.errors.invalidPhone')),
        level: z.string().optional(),
        coordinatorName: z.string().optional(),
        coordinatorPhone: z
          .string()
          .optional()
          .refine((v) => !v || isValidEthiopianPhone(v), t('people.errors.invalidPhone')),
        acquiredBy: z.enum(['waqf', 'purchase', 'around_masjid', 'other']).optional(),
        usedFor: z.string().optional(),
        contactPhone: z
          .string()
          .optional()
          .refine((v) => !v || isValidEthiopianPhone(v), t('people.errors.invalidPhone')),
        notes: z.string().optional(),
        publicVisible: z.boolean().optional(),
        publicPhone: z.string().optional(),
        jumuahTime: z.string().optional(),
        eidPrayerNote: z.string().optional(),
        amenities: z.array(z.enum(['womens_prayer','ablution','parking','wheelchair','quran_classes','library','travelers','water'])).optional(),
        khutbahLanguages: z.array(z.enum(['Amharic','Arabic','Afaan_Oromo','English'])).optional(),
        publicDescriptionAm: z.string().optional(),
        publicDescriptionEn: z.string().optional(),
        photos: z.array(z.string()).optional(),
        publicNotes: z.string().optional(),
      }),
    [t],
  );
  type FormValues = z.infer<typeof schema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      nameAm: '',
      zoneId: 'z-bahirdar',
      cityId: 'c-bahirdar',
      landStatus: 'has_map',
      status: 'active',
      publicVisible: false,
      amenities: [],
      khutbahLanguages: [],
      photos: [],
    },
    mode: 'onTouched',
  });

  const draftKey = `majlis-draft-${slug}-${id ?? 'new'}`;
  const [restorePrompt, setRestorePrompt] = useState(false);
  const [yearMode, setYearMode] = useState<'gregorian' | 'ethiopian'>('ethiopian');
  const [leadership, setLeadership] = useState<LeadershipEntry[]>([]);
  const [pendingDocs, setPendingDocs] = useState<Array<{ kind: DocumentKind; fileName: string; verified: boolean }>>([]);
  const [docKind, setDocKind] = useState<DocumentKind>('deed_map');
  const [duplicates, setDuplicates] = useState<DuplicateMatch[]>([]);
  const [activeSection, setActiveSection] = useState(0);

  const watched = form.watch();
  const debouncedName = useDebounce(watched.nameAm ?? '', 400);
  const { data: cities = [] } = useCities(watched.zoneId);
  const { data: subCities = [] } = useSubCities(watched.cityId);

  useEffect(() => {
    if (isEdit && detail) {
      const inst = detail.institution;
      form.reset({
        nameAm: inst.nameAm,
        nameEn: inst.nameEn ?? '',
        parentInstitutionId: inst.parentInstitutionId ?? '',
        zoneId: inst.zoneId,
        cityId: inst.cityId,
        subCityId: inst.subCityId ?? '',
        kebele: inst.kebele ?? '',
        lat: inst.lat,
        lng: inst.lng,
        areaSqm: inst.areaSqm,
        yearFounded: inst.yearFounded,
        landStatus: inst.landStatus,
        status: inst.status,
        managerName: inst.managerName ?? '',
        managerPhone: inst.managerPhone ?? '',
        level: inst.level ?? '',
        coordinatorName: inst.coordinatorName ?? '',
        coordinatorPhone: inst.coordinatorPhone ?? '',
        acquiredBy: inst.acquiredBy,
        usedFor: inst.usedFor ?? '',
        contactPhone: inst.contactPhone ?? '',
        notes: inst.notes ?? '',
        publicVisible: inst.publicVisible ?? false,
        publicPhone: inst.publicPhone ?? '',
        jumuahTime: inst.jumuahTime ?? '',
        eidPrayerNote: inst.eidPrayerNote ?? '',
        amenities: inst.amenities ?? [],
        khutbahLanguages: inst.khutbahLanguages ?? [],
        publicDescriptionAm: inst.publicDescriptionAm ?? '',
        publicDescriptionEn: inst.publicDescriptionEn ?? '',
        photos: inst.photos ?? [],
        publicNotes: inst.publicNotes ?? '',
      });
      setLeadership(
        detail.people.map((p) => ({ personId: p.person.id, title: p.position.title })),
      );
    } else if (!isEdit && localStorage.getItem(draftKey)) {
      setRestorePrompt(true);
    }
  }, [isEdit, detail, draftKey, form]);

  useEffect(() => {
    if (!form.formState.isDirty) return;
    const timer = setTimeout(() => {
      localStorage.setItem(draftKey, JSON.stringify(watched));
    }, 800);
    return () => clearTimeout(timer);
  }, [watched, form.formState.isDirty, draftKey]);

  useEffect(() => {
    if (debouncedName.trim().length < 2) {
      setDuplicates([]);
      return;
    }
    void institutionsApi
      .checkDuplicate({
        name: debouncedName,
        subCityId: watched.subCityId || undefined,
        excludeId: id,
      })
      .then(setDuplicates)
      .catch(() => setDuplicates([]));
  }, [debouncedName, watched.subCityId, id]);

  const blocker = useBlocker(form.formState.isDirty && !create.isPending && !update.isPending);

  if (!config) return <NotFoundPage />;
  if (isEdit && isLoading) return <LoadingSkeleton variant="page" />;

  const completeness = computeInstitutionCompleteness(
    { ...watched, type: config.type },
    (detail?.documents.length ?? 0) + pendingDocs.length,
  );

  const submitForm = async (values: FormValues, approvalStatus: 'draft' | 'pending') => {
    const payload = {
      ...values,
      type: config.type,
      approvalStatus,
      managerPhone: values.managerPhone ? normalizePhone(values.managerPhone) ?? values.managerPhone : undefined,
      coordinatorPhone: values.coordinatorPhone
        ? normalizePhone(values.coordinatorPhone) ?? values.coordinatorPhone
        : undefined,
      contactPhone: values.contactPhone ? normalizePhone(values.contactPhone) ?? values.contactPhone : undefined,
      leadership,
    };

    const saved = isEdit && id
      ? await update.mutateAsync({ id, input: payload })
      : await create.mutateAsync(payload);

    for (const doc of pendingDocs) {
      await uploadDoc.mutateAsync({
        id: saved.id,
        input: { kind: doc.kind, fileName: doc.fileName, url: `/mock/${doc.fileName}`, verified: doc.verified },
      });
    }

    localStorage.removeItem(draftKey);
    form.reset(values);
    toast.success(
      approvalStatus === 'pending'
        ? t('registry.form.submittedToast')
        : t('registry.form.savedDraftToast'),
    );
    navigate(`/registry/${slug}/${saved.id}`, { replace: true });
  };

  const sectionIds = [
    'sec-basic',
    'sec-location',
    'sec-land',
    'sec-public',
    'sec-specific',
    'sec-people',
    'sec-docs',
    'sec-notes',
  ];

  const displayYear =
    watched.yearFounded && yearMode === 'ethiopian'
      ? gregorianYearToEthiopian(watched.yearFounded)
      : watched.yearFounded ?? '';

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEdit ? t('registry.form.editTitle') : t('registry.form.createTitle', { type: t(config.singularKey) })}
        actions={
          <Button type="button" variant="outline" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            {t('common.back')}
          </Button>
        }
      />

      {restorePrompt && (
        <Alert>
          <Info className="h-4 w-4" />
          <AlertDescription className="flex flex-wrap items-center justify-between gap-2">
            <span>{t('registry.form.restoreDraftPrompt')}</span>
            <div className="flex gap-2">
              <Button
                type="button"
                size="sm"
                onClick={() => {
                  const saved = safeJsonParse<Partial<FormValues>>(localStorage.getItem(draftKey), {});
                  form.reset({ ...form.getValues(), ...saved });
                  setRestorePrompt(false);
                }}
              >
                {t('registry.form.restoreDraft')}
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={() => {
                  localStorage.removeItem(draftKey);
                  setRestorePrompt(false);
                }}
              >
                {t('registry.form.discardDraft')}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <aside className="hidden lg:block">
          <Card className="sticky top-24 space-y-4 p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-muted-foreground">
                {t('registry.columns.completeness')}
              </span>
              <CompletenessRing percent={completeness.percent} />
            </div>
            {completeness.nextHintKey && (
              <p className="text-xs text-muted-foreground">
                {t('registry.form.completenessHint', {
                  field: t(`import.fields.${completeness.nextHintKey}`, {
                    defaultValue: completeness.nextHintKey,
                  }),
                  percent: completeness.nextPercent,
                })}
              </p>
            )}
            <nav className="space-y-1">
              {sectionIds.map((secId, idx) => (
                <a
                  key={secId}
                  href={`#${secId}`}
                  onClick={() => setActiveSection(idx)}
                  className={cn(
                    'block rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                    activeSection === idx
                      ? 'bg-primary/10 text-primary'
                      : 'text-muted-foreground hover:bg-muted',
                  )}
                >
                  {idx + 1}. {t(`registry.form.sections.${idx}`)}
                </a>
              ))}
            </nav>
          </Card>
        </aside>

        <form
          onSubmit={form.handleSubmit((v) => submitForm(v, 'draft'))}
          className="space-y-6"
          noValidate
        >
          <Card className="space-y-6 p-5 sm:p-6">
            <div id="sec-basic">
              <FormSection title={t('registry.form.sections.0')}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('registry.form.nameAm')}</label>
                    <Input {...form.register('nameAm')} />
                    <FieldError message={form.formState.errors.nameAm?.message} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('registry.form.nameEn')}</label>
                    <Input {...form.register('nameEn')} />
                  </div>
                  {config.supportsParent && (
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium">
                        {t('registry.form.parentInstitution')}
                      </label>
                      <Select
                        value={watched.parentInstitutionId || '__none__'}
                        onValueChange={(v) =>
                          form.setValue('parentInstitutionId', v === '__none__' ? '' : v, {
                            shouldDirty: true,
                          })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="__none__">{t('common.none')}</SelectItem>
                          {(parentList?.items ?? []).map((inst) => (
                            <SelectItem key={inst.id} value={inst.id}>
                              {inst.nameAm}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
                <DuplicateWarningCard matches={duplicates} />
              </FormSection>
            </div>

            <div id="sec-location">
              <FormSection title={t('registry.form.sections.1')}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('registry.columns.zone')}</label>
                    <Select
                      value={watched.zoneId}
                      onValueChange={(v) => {
                        form.setValue('zoneId', v, { shouldDirty: true });
                        form.setValue('cityId', '', { shouldDirty: true });
                        form.setValue('subCityId', '', { shouldDirty: true });
                      }}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {zones.map((z) => (
                          <SelectItem key={z.id} value={z.id}>
                            {locale === 'en' ? z.nameEn : z.nameAm}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={form.formState.errors.zoneId?.message} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('registry.filters.city')}</label>
                    <Select
                      value={watched.cityId}
                      onValueChange={(v) => {
                        form.setValue('cityId', v, { shouldDirty: true });
                        form.setValue('subCityId', '', { shouldDirty: true });
                      }}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {cities.map((c) => (
                          <SelectItem key={c.id} value={c.id}>
                            {locale === 'en' ? c.nameEn : c.nameAm}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                    <FieldError message={form.formState.errors.cityId?.message} />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('masjids.filters.subCity')}</label>
                    <Select
                      value={watched.subCityId || '__none__'}
                      onValueChange={(v) =>
                        form.setValue('subCityId', v === '__none__' ? '' : v, { shouldDirty: true })
                      }
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="__none__">{t('common.none')}</SelectItem>
                        {subCities.map((sc) => (
                          <SelectItem key={sc.id} value={sc.id}>
                            {locale === 'en' ? sc.nameEn : sc.nameAm}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('registry.form.kebele')}</label>
                    <Input {...form.register('kebele')} />
                  </div>
                </div>
                <MapPicker
                  lat={watched.lat}
                  lng={watched.lng}
                  onChange={({ lat, lng }) => {
                    form.setValue('lat', lat, { shouldDirty: true });
                    form.setValue('lng', lng, { shouldDirty: true });
                  }}
                />
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('registry.form.lat')}</label>
                    <Input
                      type="number"
                      step="0.000001"
                      value={watched.lat ?? ''}
                      onChange={(e) =>
                        form.setValue('lat', e.target.value ? Number(e.target.value) : undefined, {
                          shouldDirty: true,
                        })
                      }
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('registry.form.lng')}</label>
                    <Input
                      type="number"
                      step="0.000001"
                      value={watched.lng ?? ''}
                      onChange={(e) =>
                        form.setValue('lng', e.target.value ? Number(e.target.value) : undefined, {
                          shouldDirty: true,
                        })
                      }
                    />
                  </div>
                </div>
              </FormSection>
            </div>

            <div id="sec-land">
              <FormSection title={t('registry.form.sections.2')}>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('masjids.columns.area')}</label>
                    <Input
                      type="number"
                      value={watched.areaSqm ?? ''}
                      onChange={(e) =>
                        form.setValue('areaSqm', e.target.value ? Number(e.target.value) : undefined, {
                          shouldDirty: true,
                        })
                      }
                    />
                    <FieldError message={form.formState.errors.areaSqm?.message} />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-medium">{t('masjids.columns.founded')}</label>
                      <button
                        type="button"
                        className="text-[11px] font-medium text-primary hover:underline"
                        onClick={() =>
                          setYearMode((m) => (m === 'ethiopian' ? 'gregorian' : 'ethiopian'))
                        }
                      >
                        {yearMode === 'ethiopian' ? t('calendar.ethiopian') : t('calendar.gregorian')}
                      </button>
                    </div>
                    <Input
                      type="number"
                      value={displayYear}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (!val) {
                          form.setValue('yearFounded', undefined, { shouldDirty: true });
                          return;
                        }
                        const greg =
                          yearMode === 'ethiopian'
                            ? ethiopianToGregorian(val, 6, 1).getFullYear()
                            : val;
                        form.setValue('yearFounded', greg, { shouldDirty: true });
                      }}
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('masjids.columns.landHolding')}</label>
                    <Select
                      value={watched.landStatus}
                      onValueChange={(v) => form.setValue('landStatus', v as LandStatus, { shouldDirty: true })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {LAND_STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>{t(`registry.landStatuses.${s}`)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium">{t('masjids.columns.status')}</label>
                    <Select
                      value={watched.status}
                      onValueChange={(v) => form.setValue('status', v as InstitutionStatus, { shouldDirty: true })}
                    >
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        {STATUSES.map((s) => (
                          <SelectItem key={s} value={s}>{t(`status.${s}`)}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </FormSection>
            </div>

            <>
            {['masjid','madrasa','school','charity'].includes(config.type) && (
              <Card className="space-y-5 p-5 sm:p-6" id="sec-public">
                <FormSection title={t('registry.publicProfile.title')}>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex items-center justify-between gap-3 rounded-md border p-3">
                      <span>
                        <span className="block text-sm font-medium">{t('registry.publicProfile.visible')}</span>
                        <span className="block text-xs text-muted-foreground">{t('registry.publicProfile.explanation')}</span>
                      </span>
                      <Switch checked={form.watch('publicVisible') ?? false} onCheckedChange={(value) => form.setValue('publicVisible', value, { shouldDirty: true })} />
                    </label>
                    <div>
                      <label className="mb-1 block text-xs font-medium">{t('registry.publicProfile.phone')}</label>
                      <Input value={form.watch('publicPhone') ?? ''} onChange={(event) => form.setValue('publicPhone', event.target.value, { shouldDirty: true })} />
                    </div>
                    {config.type === 'masjid' && (
                      <div>
                        <label className="mb-1 block text-xs font-medium">{t('registry.publicProfile.jumuah')}</label>
                        <Input type="time" value={form.watch('jumuahTime') ?? ''} onChange={(event) => form.setValue('jumuahTime', event.target.value, { shouldDirty: true })} />
                      </div>
                    )}
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium">{t('registry.publicProfile.descriptionAm')}</label>
                      <Textarea rows={3} value={form.watch('publicDescriptionAm') ?? ''} onChange={(event) => form.setValue('publicDescriptionAm', event.target.value, { shouldDirty: true })} />
                    </div>
                    <div className="sm:col-span-2">
                      <label className="mb-1 block text-xs font-medium">{t('registry.publicProfile.descriptionEn')}</label>
                      <Textarea rows={3} value={form.watch('publicDescriptionEn') ?? ''} onChange={(event) => form.setValue('publicDescriptionEn', event.target.value, { shouldDirty: true })} />
                    </div>
                    <div className="sm:col-span-2 rounded-md border p-3 text-xs">
                      <p className="font-medium">{t('registry.publicProfile.checklist')}</p>
                      <ul className="mt-2 space-y-1 text-muted-foreground">
                        <li>{detail?.institution.approvalStatus === 'approved' ? '✓' : '•'} {t('registry.publicProfile.approved')}</li>
                        <li>{typeof watched.lat === 'number' && typeof watched.lng === 'number' ? '✓' : '•'} {t('registry.publicProfile.coordinates')}</li>
                        <li>{(watched.photos?.length ?? 0) > 0 ? '✓' : '•'} {t('registry.publicProfile.photos')}</li>
                      </ul>
                    </div>
                  </div>
                </FormSection>
              </Card>
            )}

              <div id="sec-specific">
                <FormSection title={t('registry.form.sections.3')}>
                  {config.specificSection === 'school' && (
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium">{t('registry.form.managerName')}</label>
                        <Input {...form.register('managerName')} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">{t('registry.form.managerPhone')}</label>
                        <Input {...form.register('managerPhone')} />
                        <FieldError message={form.formState.errors.managerPhone?.message} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">{t('registry.form.schoolLevel')}</label>
                        <Input {...form.register('level')} />
                      </div>
                    </div>
                  )}
                  {config.specificSection === 'charity' && (
                    <div className="grid gap-4 sm:grid-cols-2">
                      <div>
                        <label className="mb-1 block text-xs font-medium">{t('registry.form.coordinatorName')}</label>
                        <Input {...form.register('coordinatorName')} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">{t('registry.form.coordinatorPhone')}</label>
                        <Input {...form.register('coordinatorPhone')} />
                        <FieldError message={form.formState.errors.coordinatorPhone?.message} />
                      </div>
                    </div>
                  )}
                  {config.specificSection === 'income_property' && (
                    <div className="grid gap-4 sm:grid-cols-3">
                      <div>
                        <label className="mb-1 block text-xs font-medium">{t('registry.form.acquiredBy')}</label>
                        <Select
                          value={watched.acquiredBy ?? 'waqf'}
                          onValueChange={(v) =>
                            form.setValue('acquiredBy', v as FormValues['acquiredBy'], {
                              shouldDirty: true,
                            })
                          }
                        >
                          <SelectTrigger><SelectValue /></SelectTrigger>
                          <SelectContent>
                            <SelectItem value="waqf">{t('registry.acquiredBy.waqf')}</SelectItem>
                            <SelectItem value="purchase">{t('registry.acquiredBy.purchase')}</SelectItem>
                            <SelectItem value="around_masjid">{t('registry.acquiredBy.around_masjid')}</SelectItem>
                            <SelectItem value="other">{t('registry.acquiredBy.other')}</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">{t('registry.form.usedFor')}</label>
                        <Input {...form.register('usedFor')} />
                      </div>
                      <div>
                        <label className="mb-1 block text-xs font-medium">{t('people.fields.phone')}</label>
                        <Input {...form.register('contactPhone')} />
                        <FieldError message={form.formState.errors.contactPhone?.message} />
                      </div>
                    </div>
                  )}
                </FormSection>
              </div>
            </>

            <div id="sec-people">
              <FormSection title={t('registry.form.sections.4')}>
                <PersonPicker value={leadership} onChange={setLeadership} />
              </FormSection>
            </div>

            <div id="sec-docs">
              <FormSection title={t('registry.form.sections.5')}>
                <div className="flex items-center gap-3">
                  <Select value={docKind} onValueChange={(v) => setDocKind(v as DocumentKind)}>
                    <SelectTrigger className="w-48"><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {DOC_KINDS.map((k) => (
                        <SelectItem key={k} value={k}>{t(`registry.docKinds.${k}`)}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <FileUploader
                  onChange={(file) => {
                    if (file) {
                      setPendingDocs((prev) => [
                        ...prev,
                        { kind: docKind, fileName: file.name, verified: false },
                      ]);
                    }
                  }}
                />
                {(detail?.documents.length || pendingDocs.length) ? (
                  <ul className="divide-y rounded-md border text-xs">
                    {detail?.documents.map((doc) => (
                      <li key={doc.id} className="flex items-center justify-between gap-2 px-3 py-2">
                        <span className="truncate font-medium">{doc.fileName}</span>
                        <div className="flex items-center gap-2">
                          {can('institution.approve') && (
                            <label className="flex items-center gap-1.5">
                              <Switch
                                checked={doc.verified}
                                onCheckedChange={(v) =>
                                  void verifyDoc.mutateAsync({ docId: doc.id, verified: v })
                                }
                              />
                              <span>{t('registry.verified')}</span>
                            </label>
                          )}
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            onClick={() => void deleteDoc.mutateAsync(doc.id)}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </li>
                    ))}
                    {pendingDocs.map((doc, idx) => (
                      <li key={idx} className="flex items-center justify-between gap-2 px-3 py-2">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="h-3.5 w-3.5 text-success" />
                          {doc.fileName}
                        </span>
                        <Button
                          type="button"
                          variant="ghost"
                          size="icon-sm"
                          onClick={() => setPendingDocs((p) => p.filter((_, i) => i !== idx))}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </Button>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </FormSection>
            </div>

            <div id="sec-notes">
              <FormSection title={t('registry.form.sections.6')}>
                <Textarea {...form.register('notes')} rows={3} />
              </FormSection>
            </div>
          </Card>

          <div className="flex flex-wrap justify-end gap-2">
            <Button type="submit" variant="outline" disabled={create.isPending || update.isPending}>
              <Save className="h-4 w-4" />
              {t('registry.form.saveDraft')}
            </Button>
            <Button
              type="button"
              disabled={create.isPending || update.isPending}
              onClick={form.handleSubmit((v) => submitForm(v, 'pending'))}
            >
              <Send className="h-4 w-4" />
              {t('registry.form.saveAndSubmit')}
            </Button>
          </div>
        </form>
      </div>

      <ConfirmDialog
        open={blocker.state === 'blocked'}
        onOpenChange={(open) => !open && blocker.reset?.()}
        title={t('registry.form.unsavedTitle')}
        description={t('registry.form.unsavedDescription')}
        destructive
        onConfirm={() => blocker.proceed?.()}
      />
    </div>
  );
}
