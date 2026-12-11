import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { AlertTriangle, ArrowLeft, Plus, Save, Send, Trash2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { CampaignCategory, FundType } from '@/types';
import { useCampaignDetail } from '@/hooks/use-phase3-queries';
import { usePhase3Mutations } from '@/hooks/use-phase3-mutations';
import { useInstitutions, useZones } from '@/hooks/use-api-queries';
import { PageHeader } from '@/components/common/PageHeader';
import { FieldError } from '@/components/common/FieldError';
import { FileUploader } from '@/components/common/FileUploader';
import { FundTypeChip } from '@/components/common/FundTypeChip';
import { MoneyText } from '@/components/common/MoneyText';
import { DateText } from '@/components/common/DateText';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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
import { SimpleRichEditor } from './SimpleRichEditor';
import { fileAsDataUrl } from '@/shared/media/file';

const CATEGORIES: CampaignCategory[] = [
  'building',
  'feeding',
  'zakat',
  'sadaqah',
  'education',
  'emergency',
];
const FUNDS: FundType[] = ['zakat', 'sadaqah', 'waqf', 'emergency', 'membership'];

export default function CampaignFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const locale = i18n.language === 'en' ? 'en' : 'am';

  const { data: detail } = useCampaignDetail(id);
  const { data: zones = [] } = useZones();
  const { data: masjids } = useInstitutions({ type: 'masjid', pageSize: 100 });
  const { createCampaign, updateCampaign } = usePhase3Mutations();

  const [step, setStep] = useState(1);
  const [suggestedAmounts, setSuggestedAmounts] = useState<number[]>([500, 1000, 5000]);
  const [amountInput, setAmountInput] = useState('');
  const [budgetItems, setBudgetItems] = useState<
    Array<{ id: string; item: string; quantity: number; unitPrice: number }>
  >([]);
  const [docs, setDocs] = useState<Array<{ id: string; fileName: string; kind: string; url: string }>>([]);

  const schema = useMemo(
    () =>
      z.object({
        titleAm: z.string().min(2, t('campaigns.errors.titleRequired')),
        titleEn: z.string().optional(),
        category: z.enum(['building', 'feeding', 'zakat', 'sadaqah', 'education', 'emergency']),
        description: z.string().min(5, t('campaigns.errors.descriptionRequired')),
        coverImage: z.string().optional(),
        goalAmount: z.number().positive(t('campaigns.errors.goalPositive')),
        startDate: z.string().min(1),
        endDate: z.string().min(1),
        allowRecurring: z.boolean(),
        zoneId: z.string().optional(),
        institutionId: z.string().optional(),
        beneficiaryDescription: z.string().optional(),
        location: z.string().optional(),
        fundType: z.enum(['zakat', 'sadaqah', 'waqf', 'emergency', 'membership']),
        slug: z.string().optional(),
        featured: z.boolean().optional(),
        publicSummaryAm: z.string().max(200).optional(),
        publicSummaryEn: z.string().max(200).optional(),
        allowCustomAmount: z.boolean().optional(),
        minAmount: z.number().positive().optional(),
      }),
    [t],
  );
  type FormValues = z.infer<typeof schema>;

  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: {
      titleAm: '',
      category: 'building',
      description: '',
      goalAmount: 500000,
      startDate: new Date().toISOString().slice(0, 10),
      endDate: new Date(Date.now() + 60 * 86_400_000).toISOString().slice(0, 10),
      allowRecurring: false,
      fundType: 'waqf',
      slug: '',
      featured: false,
      allowCustomAmount: true,
      minAmount: 10,
    },
  });

  useEffect(() => {
    if (isEdit && detail) {
      const c = detail.campaign;
      form.reset({
        titleAm: c.titleAm,
        titleEn: c.titleEn ?? '',
        category: c.category,
        description: c.description,
        coverImage: c.coverImage,
        goalAmount: c.goalAmount,
        startDate: c.startDate.slice(0, 10),
        endDate: c.endDate.slice(0, 10),
        allowRecurring: Boolean(c.allowRecurring),
        zoneId: c.zoneId ?? '',
        institutionId: c.institutionId ?? '',
        beneficiaryDescription: c.beneficiaryDescription ?? '',
        location: c.location ?? '',
        fundType: c.fundType,
        slug: c.slug ?? '',
        featured: Boolean(c.featured),
        publicSummaryAm: c.publicSummaryAm ?? '',
        publicSummaryEn: c.publicSummaryEn ?? '',
        allowCustomAmount: c.allowCustomAmount ?? true,
        minAmount: c.minAmount ?? 10,
      });
      if (c.suggestedAmounts) setSuggestedAmounts(c.suggestedAmounts);
      if (c.budgetItems) setBudgetItems(c.budgetItems);
      if (c.documents) setDocs(c.documents);
    }
  }, [isEdit, detail, form]);

  const budgetTotal = budgetItems.reduce((s, b) => s + b.quantity * b.unitPrice, 0);
  const fundType = form.watch('fundType');

  const submit = async (values: FormValues, status: 'draft' | 'pending_approval') => {
    const payload = {
      ...values,
      status,
      suggestedAmounts,
      budgetItems,
      documents: docs,
    };
    const saved =
      isEdit && id
        ? await updateCampaign.mutateAsync({ id, input: payload })
        : await createCampaign.mutateAsync(payload);
    toast.success(
      status === 'pending_approval' ? t('registry.form.submittedToast') : t('registry.form.savedDraftToast'),
    );
    navigate(`/fundraising/campaigns/${saved.id}`, { replace: true });
  };

  return (
    <div className="space-y-6">
      <PageHeader
        title={isEdit ? t('campaigns.form.editTitle') : t('campaigns.form.createTitle')}
        badge={<Badge variant="outline">{t('import.stepProgress', { step, total: 6 })}</Badge>}
        actions={
          <Button type="button" variant="outline" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            {t('common.back')}
          </Button>
        }
      />

      <div className="flex flex-wrap gap-1.5">
        {[1, 2, 3, 4, 5, 6].map((n) => (
          <Button
            key={n}
            type="button"
            size="sm"
            variant={step === n ? 'default' : 'outline'}
            onClick={() => setStep(n)}
          >
            {n}. {t(`campaigns.form.steps.${n}`)}
          </Button>
        ))}
      </div>

      <Card className="p-5 sm:p-6">
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">{t('registry.form.nameAm')}</label>
                <Input {...form.register('titleAm')} />
                <FieldError message={form.formState.errors.titleAm?.message} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('registry.form.nameEn')}</label>
                <Input {...form.register('titleEn')} />
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('campaigns.fields.category')}</label>
              <Select
                value={form.watch('category')}
                onValueChange={(v) => form.setValue('category', v as CampaignCategory)}
              >
                <SelectTrigger className="w-60"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {CATEGORIES.map((c) => (
                    <SelectItem key={c} value={c}>{t(`campaigns.categories.${c}`)}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('campaigns.fields.description')}</label>
              <SimpleRichEditor
                value={form.watch('description')}
                onChange={(v) => form.setValue('description', v)}
              />
              <FieldError message={form.formState.errors.description?.message} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('campaigns.form.coverImage')}</label>
              <FileUploader
                accept=".jpg,.jpeg,.png"
                onChange={(f) => {
                  if (!f) {
                    form.setValue('coverImage', '');
                    return;
                  }
                  void fileAsDataUrl(f)
                      .then((dataUrl) => form.setValue('coverImage', dataUrl))
                      .catch((error: unknown) => {
                        console.error('Could not read campaign cover image.', error);
                        toast.error(t('upload.readFailed'));
                      });
                }}
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium">{t('campaigns.fields.goalAmount')}</label>
                <Input
                  type="number"
                  value={form.watch('goalAmount')}
                  onChange={(e) => form.setValue('goalAmount', Number(e.target.value))}
                />
                <FieldError message={form.formState.errors.goalAmount?.message} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('people.positions.termStart')}</label>
                <Input type="date" {...form.register('startDate')} />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('people.positions.termEnd')}</label>
                <Input type="date" {...form.register('endDate')} />
              </div>
            </div>
            <div className="space-y-2">
              <label className="block text-xs font-medium">{t('campaigns.form.suggestedAmounts')}</label>
              <div className="flex flex-wrap items-center gap-2">
                {suggestedAmounts.map((amt) => (
                  <Badge key={amt} variant="secondary" className="gap-1.5">
                    <MoneyText amount={amt} />
                    <button
                      type="button"
                      onClick={() => setSuggestedAmounts((p) => p.filter((x) => x !== amt))}
                    >
                      ×
                    </button>
                  </Badge>
                ))}
                <Input
                  type="number"
                  value={amountInput}
                  onChange={(e) => setAmountInput(e.target.value)}
                  placeholder="1000"
                  className="h-8 w-28 text-xs"
                />
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => {
                    const n = Number(amountInput);
                    if (n > 0 && !suggestedAmounts.includes(n)) {
                      setSuggestedAmounts([...suggestedAmounts, n]);
                      setAmountInput('');
                    }
                  }}
                >
                  <Plus className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
            <label className="flex items-center gap-2 text-sm">
              <Switch
                checked={form.watch('allowRecurring')}
                onCheckedChange={(v) => form.setValue('allowRecurring', v)}
              />
              <span>{t('campaigns.form.allowRecurring')}</span>
            </label>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">{t('registry.columns.zone')}</label>
                <Select
                  value={form.watch('zoneId') || '__none__'}
                  onValueChange={(v) => form.setValue('zoneId', v === '__none__' ? '' : v)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">{t('common.none')}</SelectItem>
                    {zones.map((z) => (
                      <SelectItem key={z.id} value={z.id}>{locale === 'en' ? z.nameEn : z.nameAm}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('people.filters.institution')}</label>
                <Select
                  value={form.watch('institutionId') || '__none__'}
                  onValueChange={(v) => form.setValue('institutionId', v === '__none__' ? '' : v)}
                >
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    <SelectItem value="__none__">{t('common.none')}</SelectItem>
                    {(masjids?.items ?? []).map((m) => (
                      <SelectItem key={m.id} value={m.id}>{m.nameAm}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('campaigns.form.beneficiary')}</label>
              <Textarea {...form.register('beneficiaryDescription')} rows={3} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('dashboard.events.location')}</label>
              <Input {...form.register('location')} />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <div className="grid gap-3 sm:grid-cols-2">
              {FUNDS.map((f) => (
                <button
                  key={f}
                  type="button"
                  onClick={() => form.setValue('fundType', f)}
                  className={`rounded-lg border p-4 text-left transition-colors ${
                    fundType === f ? 'border-primary bg-primary/5' : 'hover:bg-muted/40'
                  }`}
                >
                  <FundTypeChip fundType={f} />
                  <p className="mt-2 text-xs text-muted-foreground">{t(`campaigns.fundNotes.${f}`)}</p>
                </button>
              ))}
            </div>
            {fundType === 'zakat' && (
              <Alert variant="warning">
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>{t('campaigns.zakatWarningTitle')}</AlertTitle>
                <AlertDescription>{t('campaigns.zakatWarningBody')}</AlertDescription>
              </Alert>
            )}
          </div>
        )}

        {step === 5 && (
          <div className="space-y-6">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">{t('campaigns.form.budgetTable')}</h3>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() =>
                    setBudgetItems((p) => [
                      ...p,
                      { id: `bi-${Date.now()}`, item: '', quantity: 1, unitPrice: 0 },
                    ])
                  }
                >
                  <Plus className="h-3.5 w-3.5" />
                  {t('common.add')}
                </Button>
              </div>
              <div className="space-y-2">
                {budgetItems.map((row, idx) => (
                  <div key={row.id} className="grid grid-cols-[1fr_80px_110px_110px_36px] items-center gap-2">
                    <Input
                      value={row.item}
                      placeholder={t('campaigns.form.budgetItem')}
                      onChange={(e) =>
                        setBudgetItems((p) =>
                          p.map((x, i) => (i === idx ? { ...x, item: e.target.value } : x)),
                        )
                      }
                    />
                    <Input
                      type="number"
                      value={row.quantity}
                      onChange={(e) =>
                        setBudgetItems((p) =>
                          p.map((x, i) => (i === idx ? { ...x, quantity: Number(e.target.value) } : x)),
                        )
                      }
                    />
                    <Input
                      type="number"
                      value={row.unitPrice}
                      onChange={(e) =>
                        setBudgetItems((p) =>
                          p.map((x, i) => (i === idx ? { ...x, unitPrice: Number(e.target.value) } : x)),
                        )
                      }
                    />
                    <MoneyText amount={row.quantity * row.unitPrice} className="text-xs font-medium" />
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon-sm"
                      onClick={() => setBudgetItems((p) => p.filter((_, i) => i !== idx))}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                ))}
              </div>
              <p className="text-right text-sm font-semibold">
                {t('campaigns.form.budgetTotal')}: <MoneyText amount={budgetTotal} />
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="text-sm font-semibold">{t('registry.form.sections.5')}</h3>
              <FileUploader
                onChange={(f) => {
                  if (f) {
                    setDocs((p) => [
                      ...p,
                      { id: `cd-${Date.now()}`, fileName: f.name, kind: 'letter', url: `/mock/${f.name}` },
                    ]);
                  }
                }}
              />
            </div>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-3 text-sm">
            <h3 className="font-semibold">{form.watch('titleAm')}</h3>
            <FundTypeChip fundType={fundType} />
            <p>
              {t('campaigns.fields.goalAmount')}: <MoneyText amount={form.watch('goalAmount')} />
            </p>
            <p>
              <DateText value={form.watch('startDate')} /> – <DateText value={form.watch('endDate')} />
            </p>
          </div>
        )}
      </Card>

      <div className="flex flex-wrap justify-between gap-2">
        <Button type="button" variant="outline" disabled={step === 1} onClick={() => setStep((s) => s - 1)}>
          {t('common.previous')}
        </Button>
        <div className="flex flex-wrap gap-2">
          {step < 6 ? (
            <Button type="button" onClick={() => setStep((s) => s + 1)}>
              {t('common.next')}
            </Button>
          ) : (
            <>
              <Button
                type="button"
                variant="outline"
                onClick={form.handleSubmit((v) => submit(v, 'draft'))}
              >
                <Save className="h-4 w-4" />
                {t('registry.form.saveDraft')}
              </Button>
              <Button type="button" onClick={form.handleSubmit((v) => submit(v, 'pending_approval'))}>
                <Send className="h-4 w-4" />
                {t('registry.form.saveAndSubmit')}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
