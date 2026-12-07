import { useState } from 'react';
import { CheckCircle2, XCircle } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { Campaign, ZakatCategory } from '@/types';
import { usePhase3Mutations } from '@/hooks/use-phase3-mutations';
import { usePermissions } from '@/hooks/use-permissions';
import { MoneyText } from '@/components/common/MoneyText';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

const ZAKAT_CATEGORIES: ZakatCategory[] = [
  'fuqara',
  'masakin',
  'amilin',
  'muallaf',
  'riqab',
  'gharimin',
  'fi_sabilillah',
  'ibn_sabil',
];

const CHECKLIST_KEYS = ['eligibleBeneficiaries', 'separateAccount', 'clearDistributionPlan'];

export function ZakatReviewPanel({
  campaign,
  onDone,
}: {
  campaign: Campaign;
  onDone: () => void;
}) {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const { reviewZakat } = usePhase3Mutations();

  const canReview = can('campaign.approve_zakat');
  const [category, setCategory] = useState<ZakatCategory>(campaign.zakatCategory ?? 'fuqara');
  const [checklist, setChecklist] = useState<Record<string, boolean>>({
    eligibleBeneficiaries: true,
    separateAccount: true,
    clearDistributionPlan: false,
  });
  const [note, setNote] = useState('');

  const submit = async (decision: 'approved' | 'rejected') => {
    if (!note.trim()) {
      toast.error(t('approvals.commentRequired'));
      return;
    }
    await reviewZakat.mutateAsync({
      id: campaign.id,
      decision,
      zakatCategory: category,
      checklist,
      note,
    });
    toast.success(t('approvals.decisionSaved'));
    onDone();
  };

  return (
    <div className="space-y-4 rounded-lg border bg-muted/20 p-4">
      <div>
        <h4 className="font-semibold">{t('approvals.zakatReviewTitle')}</h4>
        <p className="text-xs text-muted-foreground">{campaign.beneficiaryDescription ?? campaign.description}</p>
        <p className="mt-1 text-xs">
          {t('campaigns.fields.goalAmount')}: <MoneyText amount={campaign.goalAmount} className="font-semibold" />
        </p>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium">{t('approvals.zakatCategory')}</label>
        <Select value={category} onValueChange={(v) => setCategory(v as ZakatCategory)} disabled={!canReview}>
          <SelectTrigger><SelectValue /></SelectTrigger>
          <SelectContent>
            {ZAKAT_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>{t(`approvals.zakatCategories.${c}`)}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <div className="space-y-2">
        <p className="text-xs font-medium">{t('approvals.zakatChecklist')}</p>
        {CHECKLIST_KEYS.map((key) => (
          <label key={key} className="flex items-center gap-2 text-xs">
            <Checkbox
              checked={Boolean(checklist[key])}
              disabled={!canReview}
              onCheckedChange={(v) => setChecklist((p) => ({ ...p, [key]: Boolean(v) }))}
            />
            <span>{t(`approvals.checklist.${key}`)}</span>
          </label>
        ))}
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium">{t('approvals.scholarNote')}</label>
        <Textarea
          value={note}
          onChange={(e) => setNote(e.target.value)}
          rows={3}
          disabled={!canReview}
        />
      </div>

      {canReview && (
        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" onClick={() => void submit('approved')}>
            <CheckCircle2 className="h-4 w-4" />
            {t('approvals.approve')}
          </Button>
          <Button type="button" size="sm" variant="destructive" onClick={() => void submit('rejected')}>
            <XCircle className="h-4 w-4" />
            {t('approvals.reject')}
          </Button>
        </div>
      )}
    </div>
  );
}
