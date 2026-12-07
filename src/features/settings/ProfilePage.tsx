import { useState } from 'react';
import { QrCode, ShieldCheck } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { adminApi } from '@/api/admin';
import { useAuthStore } from '@/stores/auth';
import { PageHeader } from '@/components/common/PageHeader';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';

export default function ProfilePage() {
  const { t } = useTranslation();
  const user = useAuthStore((s) => s.user);
  const setUser = useAuthStore((s) => s.setUser);

  const [name, setName] = useState(user?.name ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [twoFa, setTwoFa] = useState(false);

  if (!user) return null;

  return (
    <div className="space-y-6">
      <PageHeader title={t('topbar.profile')} badge={<Badge variant="gold">{t(`roles.${user.role}`)}</Badge>} />

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className="space-y-4 p-5">
          <h2 className="font-semibold">{t('people.editTitle')}</h2>
          <div className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-medium">{t('people.fields.fullName')}</label>
              <Input value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div>
              <label className="mb-1 block text-xs font-medium">{t('people.fields.phone')}</label>
              <Input value={phone} onChange={(e) => setPhone(e.target.value)} />
            </div>
            <Button
              type="button"
              size="sm"
              onClick={async () => {
                const updated = await adminApi.updateProfile({ name, phone });
                setUser(updated);
                toast.success(t('lookups.saved'));
              }}
            >
              {t('common.save')}
            </Button>
          </div>
        </Card>

        <Card className="space-y-4 p-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 font-semibold">
              <ShieldCheck className="h-4 w-4 text-primary" />
              <span>2FA</span>
            </div>
            <Switch checked={twoFa} onCheckedChange={setTwoFa} />
          </div>
          {twoFa && (
            <div className="flex items-center gap-3 rounded-md border bg-muted/30 p-3 text-xs">
              <QrCode className="h-12 w-12 text-primary" />
              <span>{t('auth.twoFactor.devCode')}</span>
            </div>
          )}
          {user.role === 'MASJID_ADMIN' && (
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={async () => {
                await adminApi.requestAccess({ requestedRole: 'ZONE_ADMIN', zoneId: user.zoneId });
                toast.success(t('profile.accessRequested'));
              }}
            >
              {t('profile.requestZoneAccess')}
            </Button>
          )}
        </Card>
      </div>
    </div>
  );
}
