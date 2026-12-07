import { useState } from 'react';
import { useQueryClient } from '@tanstack/react-query';
import { KeyRound, LogOut, ShieldCheck, UserPlus } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import type { Permission, Role } from '@/types';
import { adminApi } from '@/api/admin';
import { useInstitutions, useZones } from '@/hooks/use-api-queries';
import { useAdminUsers, useRoleMatrix } from '@/hooks/use-phase4-queries';
import { ALL_PERMISSIONS, ROLE_ORDER } from '@/lib/permissions';
import { PageHeader } from '@/components/common/PageHeader';
import { DateText } from '@/components/common/DateText';
import { StatusBadge } from '@/components/common/StatusBadge';
import { LoadingSkeleton } from '@/components/common/LoadingSkeleton';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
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

export default function UsersPage() {
  const { t, i18n } = useTranslation();
  const qc = useQueryClient();
  const locale = i18n.language === 'en' ? 'en' : 'am';

  const { data: usersData, isLoading } = useAdminUsers();
  const { data: matrix } = useRoleMatrix();
  const { data: zones = [] } = useZones();
  const { data: masjids } = useInstitutions({ type: 'masjid', pageSize: 100 });

  const [inviteOpen, setInviteOpen] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<Role>('ZONE_ADMIN');
  const [zoneId, setZoneId] = useState('z-bahirdar');
  const [institutionId, setInstitutionId] = useState('');
  const [inviteLink, setInviteLink] = useState('');

  const refresh = () => {
    void qc.invalidateQueries({ queryKey: ['admin'] });
  };

  const handleInvite = async () => {
    if (!name.trim() || !email.trim()) return;
    const res = await adminApi.inviteUser({
      name,
      email,
      phone,
      role,
      zoneId: role === 'ZONE_ADMIN' || role === 'MASJID_ADMIN' ? zoneId : undefined,
      institutionId: role === 'MASJID_ADMIN' ? institutionId : undefined,
    });
    setInviteLink(res.inviteLink);
    refresh();
    toast.success(t('users.invitedToast'));
  };

  const togglePermission = async (targetRole: Role, perm: Permission) => {
    if (!matrix || targetRole === 'SUPER_ADMIN') return;
    const current = matrix[targetRole] ?? [];
    const next = current.includes(perm)
      ? current.filter((p) => p !== perm)
      : [...current, perm];
    await adminApi.updateRolePermissions(targetRole, next);
    refresh();
    toast.success(t('lookups.saved'));
  };

  return (
    <div className="space-y-4">
      <PageHeader
        title={t('nav.items.users')}
        actions={
          <Button type="button" size="sm" onClick={() => setInviteOpen(true)}>
            <UserPlus className="h-4 w-4" />
            {t('users.invite')}
          </Button>
        }
      />

      <Tabs defaultValue="users" className="space-y-4">
        <TabsList>
          <TabsTrigger value="users">{t('nav.items.users')}</TabsTrigger>
          <TabsTrigger value="roles">{t('users.rolesMatrix')}</TabsTrigger>
        </TabsList>

        <TabsContent value="users">
          {isLoading ? (
            <LoadingSkeleton variant="table" />
          ) : (
            <Card className="overflow-x-auto">
              <table className="w-full text-xs">
                <thead className="bg-muted">
                  <tr>
                    <th className="px-3 py-2 text-left">{t('people.fields.fullName')}</th>
                    <th className="px-3 py-2 text-left">{t('users.role')}</th>
                    <th className="px-3 py-2 text-left">{t('scope.label')}</th>
                    <th className="px-3 py-2 text-left">2FA</th>
                    <th className="px-3 py-2 text-left">{t('users.lastLogin')}</th>
                    <th className="px-3 py-2 text-left">{t('masjids.columns.status')}</th>
                    <th className="px-3 py-2 text-right">{t('common.actions')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {(usersData?.items ?? []).map((u) => (
                    <tr key={u.id}>
                      <td className="px-3 py-2">
                        <p className="font-semibold">{u.name}</p>
                        <p className="text-muted-foreground">{u.email}</p>
                      </td>
                      <td className="px-3 py-2">
                        <Badge variant="outline">{t(`roles.${u.role}`)}</Badge>
                      </td>
                      <td className="px-3 py-2">
                        {u.institutionNameAm ?? u.zoneNameAm ?? t('scope.regionValue')}
                      </td>
                      <td className="px-3 py-2">
                        {u.twoFactorEnabled ? (
                          <Badge variant="success" className="gap-1">
                            <ShieldCheck className="h-3 w-3" />
                            2FA
                          </Badge>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="px-3 py-2">
                        {u.lastLoginAt ? <DateText value={u.lastLoginAt} /> : '—'}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-2">
                          <Switch
                            checked={u.isActive}
                            onCheckedChange={async (checked) => {
                              await adminApi.updateUser(u.id, { isActive: checked });
                              refresh();
                            }}
                          />
                          <StatusBadge status={u.isActive ? 'active' : 'inactive'} />
                        </div>
                      </td>
                      <td className="px-3 py-2 text-right">
                        <div className="inline-flex gap-1">
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t('users.resetPassword')}
                            onClick={() => toast.success(t('users.resetSent'))}
                          >
                            <KeyRound className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-sm"
                            aria-label={t('users.forceLogout')}
                            onClick={async () => {
                              await adminApi.forceLogout(u.id);
                              toast.success(t('users.forcedLogout'));
                            }}
                          >
                            <LogOut className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="roles">
          <Card className="overflow-x-auto p-4">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b">
                  <th className="px-2 py-2 text-left">Permission</th>
                  {ROLE_ORDER.map((r) => (
                    <th key={r} className="px-2 py-2 text-center">{t(`roles.${r}`)}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y">
                {ALL_PERMISSIONS.map((perm) => (
                  <tr key={perm}>
                    <td className="px-2 py-2 font-mono">{perm}</td>
                    {ROLE_ORDER.map((r) => (
                      <td key={r} className="px-2 py-2 text-center">
                        <Checkbox
                          checked={Boolean(matrix?.[r]?.includes(perm))}
                          disabled={r === 'SUPER_ADMIN'}
                          onCheckedChange={() => void togglePermission(r, perm)}
                        />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </Card>
        </TabsContent>
      </Tabs>

      <Dialog
        open={inviteOpen}
        onOpenChange={(o) => {
          if (!o) setInviteLink('');
          setInviteOpen(o);
        }}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t('users.invite')}</DialogTitle>
          </DialogHeader>
          <div className="space-y-3">
            <Input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('people.fields.fullName')} />
            <Input value={email} onChange={(e) => setEmail(e.target.value)} placeholder={t('people.fields.email')} />
            <Input value={phone} onChange={(e) => setPhone(e.target.value)} placeholder={t('people.fields.phone')} />
            <Select value={role} onValueChange={(v) => setRole(v as Role)}>
              <SelectTrigger><SelectValue /></SelectTrigger>
              <SelectContent>
                {ROLE_ORDER.map((r) => (
                  <SelectItem key={r} value={r}>{t(`roles.${r}`)}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {(role === 'ZONE_ADMIN' || role === 'MASJID_ADMIN') && (
              <Select value={zoneId} onValueChange={setZoneId}>
                <SelectTrigger><SelectValue /></SelectTrigger>
                <SelectContent>
                  {zones.map((z) => (
                    <SelectItem key={z.id} value={z.id}>{locale === 'en' ? z.nameEn : z.nameAm}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {role === 'MASJID_ADMIN' && (
              <Select value={institutionId} onValueChange={setInstitutionId}>
                <SelectTrigger><SelectValue placeholder={t('people.filters.institution')} /></SelectTrigger>
                <SelectContent>
                  {(masjids?.items ?? []).map((m) => (
                    <SelectItem key={m.id} value={m.id}>{m.nameAm}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
            {inviteLink && (
              <div className="rounded-md bg-muted p-2.5 text-xs">
                <p className="font-semibold">{t('users.inviteLink')}:</p>
                <p className="break-all font-mono">{inviteLink}</p>
              </div>
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setInviteOpen(false)}>{t('common.close')}</Button>
            <Button onClick={() => void handleInvite()}>{t('users.sendInvite')}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
