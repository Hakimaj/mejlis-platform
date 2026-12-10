import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { AlertTriangle, Copy, Save } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { adminApi } from '@/api/admin';
import { useSystemSettings } from '@/hooks/use-phase4-queries';
import { PageHeader } from '@/components/common/PageHeader';
import { DateText } from '@/components/common/DateText';
import { FileUploader } from '@/components/common/FileUploader';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input, Textarea } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import LookupsAdminPage from './LookupsAdminPage';
import { usePermissions } from '@/hooks/use-permissions';

export default function SettingsPage() {
  const { t } = useTranslation();
  const qc = useQueryClient();
  const { data, isLoading } = useSystemSettings();
  const [saving, setSaving] = useState(false);
  const { isSuperAdmin } = usePermissions();

  if (isLoading || !data) return <LoadingSkeleton variant="page" />;

  const savePartial = async (patch: Parameters<typeof adminApi.updateSettings>[0]) => {
    setSaving(true);
    await adminApi.updateSettings(patch);
    await qc.invalidateQueries({ queryKey: ['admin', 'settings'] });
    setSaving(false);
    toast.success(t('lookups.saved'));
  };

  return (
    <div className="space-y-6">
      <PageHeader title={t('nav.items.settings')} />

      <Tabs defaultValue="organization" className="space-y-4">
        <TabsList className="flex-wrap">
          <TabsTrigger value="organization">{t('settings.tabs.organization')}</TabsTrigger>
          <TabsTrigger value="payments">{t('settings.tabs.payments')}</TabsTrigger>
          <TabsTrigger value="notifications">{t('settings.tabs.notifications')}</TabsTrigger>
          <TabsTrigger value="fundRules">{t('settings.tabs.fundRules')}</TabsTrigger>
          <TabsTrigger value="security">{t('settings.tabs.security')}</TabsTrigger>
          <TabsTrigger value="data">{t('settings.tabs.data')}</TabsTrigger>
          {isSuperAdmin && <TabsTrigger value="public">{t('settings.tabs.publicSite')}</TabsTrigger>}
        </TabsList>

        <TabsContent value="organization">
          <Card className="space-y-4 p-5">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium">{t('registry.form.nameAm')}</label>
                <Input defaultValue={data.organization.nameAm} id="org-name-am" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('registry.form.nameEn')}</label>
                <Input defaultValue={data.organization.nameEn} id="org-name-en" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('people.fields.phone')}</label>
                <Input defaultValue={data.organization.phone} id="org-phone" />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium">{t('people.fields.email')}</label>
                <Input defaultValue={data.organization.email} id="org-email" />
              </div>
            </div>
            <FileUploader accept=".png,.jpg,.svg" />
            <Button
              type="button"
              size="sm"
              disabled={saving}
              onClick={() =>
                void savePartial({
                  organization: {
                    ...data.organization,
                    nameAm: (document.getElementById('org-name-am') as HTMLInputElement).value,
                    nameEn: (document.getElementById('org-name-en') as HTMLInputElement).value,
                  },
                })
              }
            >
              <Save className="h-4 w-4" />
              {t('common.save')}
            </Button>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <Alert variant="warning">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription className="text-xs">{t('settings.keysWarning')}</AlertDescription>
          </Alert>
          <div className="grid gap-4 sm:grid-cols-2">
            {data.gateways.map((gw) => (
              <Card key={gw.id} className="space-y-3 p-4 text-xs">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold">{gw.name}</span>
                    <Badge variant={gw.mode === 'live' ? 'success' : 'warning'}>{gw.mode}</Badge>
                  </div>
                  <Switch
                    checked={gw.enabled}
                    onCheckedChange={(v) =>
                      void savePartial({
                        gateways: data.gateways.map((g) =>
                          g.id === gw.id ? { ...g, enabled: v } : g,
                        ),
                      })
                    }
                  />
                </div>
                <Input value={gw.maskedKey} readOnly className="h-8 font-mono text-xs" />
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate font-mono text-muted-foreground">{gw.webhookUrl}</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon-sm"
                    onClick={async () => {
                      await navigator.clipboard?.writeText(gw.webhookUrl);
                      toast.success(t('registry.detail.linkCopied'));
                    }}
                  >
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => toast.success(t('settings.testPaymentOk', { gateway: gw.name }))}
                >
                  {t('settings.testPayment')}
                </Button>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="notifications">
          <Card className="space-y-4 p-5 text-xs">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium">SMS (አማርኛ)</label>
                <Textarea defaultValue={data.templates.smsAm} rows={3} />
              </div>
              <div>
                <label className="mb-1 block font-medium">SMS (English)</label>
                <Textarea defaultValue={data.templates.smsEn} rows={3} />
              </div>
            </div>
            <div className="rounded-md bg-muted/40 p-3">
              <strong>{t('upload.preview')}:</strong>{' '}
              {data.templates.smsAm
                .replace('{donor_name}', 'አቶ ሰሊም')
                .replace('{amount}', 'ETB 1,000.00')
                .replace('{campaign}', 'ጃሚዓ መስጊድ')}
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="fundRules">
          <Card className="space-y-4 p-5 text-xs">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1 block font-medium">{t('settings.expenseThreshold')}</label>
                <Input type="number" defaultValue={data.fundRules.expenseApprovalThreshold} />
              </div>
              <div>
                <label className="mb-1 block font-medium">{t('settings.receiptThreshold')}</label>
                <Input type="number" defaultValue={data.fundRules.receiptRequiredThreshold} />
              </div>
            </div>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card className="space-y-3 p-5 text-xs">
            <p>
              {t('settings.sessionTimeout')}:{' '}
              <strong>{data.security.sessionTimeoutMinutes} min</strong>
            </p>
            <p>
              {t('settings.minPassword')}: <strong>{data.security.minPasswordLength}</strong>
            </p>
          </Card>
        </TabsContent>

        <TabsContent value="data" className="space-y-6">
          <Card className="flex flex-wrap items-center justify-between gap-3 p-4 text-xs">
            <div>
              <p className="font-semibold">{t('settings.backupStatus')}</p>
              <p className="text-muted-foreground">
                <DateText value={data.backup.lastBackupAt} withTime />
              </p>
            </div>
            <Badge variant="success">{data.backup.status}</Badge>
          </Card>
          <LookupsAdminPage />
        </TabsContent>
        {isSuperAdmin && (
          <TabsContent value="public">
            <Card className="space-y-4 p-5">
              <div className="grid gap-4 sm:grid-cols-2">
                <div><label className="mb-1 block text-xs font-medium">{t('settings.public.heroAm')}</label><Textarea id="public-hero-am" defaultValue={data.publicSite.heroTextAm} /></div>
                <div><label className="mb-1 block text-xs font-medium">{t('settings.public.heroEn')}</label><Textarea id="public-hero-en" defaultValue={data.publicSite.heroTextEn} /></div>
                <div><label className="mb-1 block text-xs font-medium">{t('settings.public.minDonation')}</label><Input id="public-min" type="number" defaultValue={data.publicSite.minDonation} /></div>
                <div><label className="mb-1 block text-xs font-medium">{t('settings.public.maxDonation')}</label><Input id="public-max" type="number" defaultValue={data.publicSite.maxDonation} /></div>
                <div><label className="mb-1 block text-xs font-medium">{t('settings.public.nisab')}</label><Input id="public-nisab" type="number" defaultValue={data.publicSite.nisabValue} /></div>
                <div><label className="mb-1 block text-xs font-medium">{t('settings.public.receiptFooter')}</label><Input id="public-footer" defaultValue={data.publicSite.receiptFooterText} /></div>
              </div>
              <label className="flex items-center gap-2 text-sm"><Switch checked={data.publicSite.maintenanceMode} onCheckedChange={(maintenanceMode) => void savePartial({ publicSite: { ...data.publicSite, maintenanceMode } })} />{t('settings.public.maintenance')}</label>
              <Button type="button" size="sm" onClick={() => void savePartial({
                publicSite: {
                  ...data.publicSite,
                  heroTextAm: (document.getElementById('public-hero-am') as HTMLTextAreaElement).value,
                  heroTextEn: (document.getElementById('public-hero-en') as HTMLTextAreaElement).value,
                  minDonation: Number((document.getElementById('public-min') as HTMLInputElement).value),
                  maxDonation: Number((document.getElementById('public-max') as HTMLInputElement).value),
                  nisabValue: Number((document.getElementById('public-nisab') as HTMLInputElement).value),
                  receiptFooterText: (document.getElementById('public-footer') as HTMLInputElement).value,
                  nisabUpdatedAt: new Date().toISOString(),
                },
              })}><Save className="h-4 w-4" />{t('common.save')}</Button>
            </Card>
          </TabsContent>
        )}
      </Tabs>
    </div>
  );
}
