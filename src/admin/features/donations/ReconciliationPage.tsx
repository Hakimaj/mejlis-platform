import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowLeft, CheckCircle2, Upload } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { ReconciliationRow } from '@/types/api';
import { donationsApi } from '@/api/donations';
import { PageHeader } from '@/components/common/PageHeader';
import { MoneyText } from '@/components/common/MoneyText';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';

export default function ReconciliationPage() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [rows, setRows] = useState<ReconciliationRow[]>([]);

  const handleCsv = async (file: File) => {
    const text = await file.text();
    const parsed = text
      .split(/\r?\n/)
      .slice(1)
      .map((line) => line.split(','))
      .filter((cols) => cols[0]?.trim())
      .map((cols) => ({ txRef: cols[0].trim(), amount: Number(cols[1] ?? 0) }));
    const res = await donationsApi.reconcile(parsed);
    setRows(res);
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('donations.reconcile')}
        actions={
          <Button type="button" variant="outline" size="sm" onClick={() => navigate(-1)}>
            <ArrowLeft className="h-4 w-4" />
            {t('common.back')}
          </Button>
        }
      />

      <Card className="p-6">
        <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed p-8 text-center hover:border-primary/40">
          <Upload className="h-6 w-6 text-primary" />
          <span className="text-sm font-medium">{t('donations.reconcilePrompt')}</span>
          <span className="text-xs text-muted-foreground">CSV: txRef,amount</span>
          <input
            type="file"
            accept=".csv"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) void handleCsv(f);
            }}
          />
        </label>
      </Card>

      {rows.length > 0 && (
        <Card className="overflow-hidden">
          <table className="w-full text-xs">
            <thead className="bg-muted">
              <tr>
                <th className="px-3 py-2 text-left">{t('donations.txRef')}</th>
                <th className="px-3 py-2 text-left">{t('donations.csvAmount')}</th>
                <th className="px-3 py-2 text-left">{t('donations.systemAmount')}</th>
                <th className="px-3 py-2 text-left">{t('masjids.columns.status')}</th>
                <th className="px-3 py-2 text-right">{t('common.actions')}</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.txRef}>
                  <td className="px-3 py-2 font-mono">{r.txRef}</td>
                  <td className="px-3 py-2"><MoneyText amount={r.csvAmount} /></td>
                  <td className="px-3 py-2">
                    {r.donationAmount !== undefined ? <MoneyText amount={r.donationAmount} /> : '—'}
                  </td>
                  <td className="px-3 py-2">
                    <Badge
                      variant={
                        r.status === 'matched'
                          ? 'success'
                          : r.status === 'amount_mismatch'
                            ? 'warning'
                            : 'danger'
                      }
                    >
                      {t(`donations.reconcileStatus.${r.status}`)}
                    </Badge>
                  </td>
                  <td className="px-3 py-2 text-right">
                    {r.status !== 'matched' && (
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setRows((prev) =>
                            prev.map((x) => (x.txRef === r.txRef ? { ...x, status: 'matched' } : x)),
                          );
                          toast.success(t('donations.resolvedToast'));
                        }}
                      >
                        <CheckCircle2 className="h-3.5 w-3.5" />
                        {t('donations.resolve')}
                      </Button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}
    </div>
  );
}
