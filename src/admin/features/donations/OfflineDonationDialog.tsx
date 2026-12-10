import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useCampaigns } from '@/hooks/use-phase3-queries';
import { usePhase3Mutations } from '@/hooks/use-phase3-mutations';
import { FileUploader } from '@/components/common/FileUploader';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface OfflineDonationDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function OfflineDonationDialog({ open, onOpenChange }: OfflineDonationDialogProps) {
  const { t } = useTranslation();
  const { data: campaigns } = useCampaigns({ pageSize: 100 });
  const { recordOfflineDonation } = usePhase3Mutations();

  const [campaignId, setCampaignId] = useState('camp-01');
  const [gateway, setGateway] = useState<'cash' | 'bank'>('cash');
  const [amount, setAmount] = useState('');
  const [receiptNumber, setReceiptNumber] = useState('');
  const [donorName, setDonorName] = useState('');
  const [donorPhone, setDonorPhone] = useState('');
  const [isAnonymous, setIsAnonymous] = useState(false);
  const [depositSlipUrl, setDepositSlipUrl] = useState<string | undefined>();

  const submit = async () => {
    const num = Number(amount);
    if (!campaignId || !num || num <= 0 || !receiptNumber.trim()) return;
    await recordOfflineDonation.mutateAsync({
      campaignId,
      amount: num,
      gateway,
      receiptNumber: receiptNumber.trim(),
      donorName: isAnonymous ? undefined : donorName.trim() || undefined,
      donorPhone: isAnonymous ? undefined : donorPhone.trim() || undefined,
      isAnonymous,
      depositSlipUrl,
    });
    toast.success(t('donations.offlineRecorded'));
    setAmount('');
    setReceiptNumber('');
    setDonorName('');
    setDonorPhone('');
    onOpenChange(false);
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] max-w-lg overflow-y-auto">
        <DialogHeader>
          <DialogTitle>{t('donations.recordOffline')}</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-medium">{t('command.campaigns')}</label>
            <Select value={campaignId} onValueChange={setCampaignId}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {(campaigns?.items ?? []).map((c) => (
                  <SelectItem key={c.id} value={c.id}>{c.titleAm}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium">{t('donations.gateway')}</label>
              <Select value={gateway} onValueChange={(v) => setGateway(v as 'cash' | 'bank')}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">{t('donations.gateways.cash')}</SelectItem>
                  <SelectItem value="bank">{t('donations.gateways.bank')}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('donations.amount')}</label>
              <Input type="number" value={amount} onChange={(e) => setAmount(e.target.value)} />
            </div>
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium">{t('donations.receiptNumber')}</label>
            <Input value={receiptNumber} onChange={(e) => setReceiptNumber(e.target.value)} />
          </div>
          <label className="flex items-center gap-2 text-xs">
            <Switch checked={isAnonymous} onCheckedChange={setIsAnonymous} />
            <span>{t('dashboard.recentDonations.anonymous')}</span>
          </label>
          {!isAnonymous && (
            <div className="grid gap-3 sm:grid-cols-2">
              <Input
                value={donorName}
                onChange={(e) => setDonorName(e.target.value)}
                placeholder={t('people.fields.fullName')}
              />
              <Input
                value={donorPhone}
                onChange={(e) => setDonorPhone(e.target.value)}
                placeholder={t('people.fields.phone')}
              />
            </div>
          )}
          <div>
            <label className="mb-1 block text-xs font-medium">{t('donations.depositSlip')}</label>
            <FileUploader
              onChange={(f) => {
                if (f) setDepositSlipUrl(`/mock/slips/${f.name}`);
              }}
            />
          </div>
        </div>
        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t('common.cancel')}
          </Button>
          <Button
            type="button"
            disabled={!amount || !receiptNumber.trim() || recordOfflineDonation.isPending}
            onClick={() => void submit()}
          >
            {t('common.save')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
