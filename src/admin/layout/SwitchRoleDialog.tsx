import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Check, Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useQueryClient } from '@tanstack/react-query';
import type { Role } from '@/types';
import { ROLE_ORDER } from '@/lib/permissions';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';
import { adminPath } from '@/lib/admin-path';

interface SwitchRoleDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function SwitchRoleDialog({ open, onOpenChange }: SwitchRoleDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const devLogin = useAuthStore((state) => state.devLogin);
  const currentRole = useAuthStore((state) => state.user?.role);
  const setZoneFilter = useUiStore((state) => state.setZoneFilter);
  const [switching, setSwitching] = useState<Role | null>(null);

  const switchTo = async (role: Role) => {
    if (switching) return;
    setSwitching(role);
    try {
      await devLogin(role);
      queryClient.clear();
      setZoneFilter(null);
      onOpenChange(false);
      navigate(adminPath());
    } finally {
      setSwitching(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{t('topbar.switchRole')}</DialogTitle>
          <DialogDescription>{t('auth.login.quickLoginHint')}</DialogDescription>
        </DialogHeader>
        <ul className="space-y-1.5">
          {ROLE_ORDER.map((role) => {
            const active = role === currentRole;
            return (
              <li key={role}>
                <button
                  type="button"
                  onClick={() => switchTo(role)}
                  disabled={active || switching !== null}
                  className={cn(
                    'flex w-full items-center justify-between gap-3 rounded-md border px-3 py-2.5 text-left text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-default',
                    active ? 'border-primary/30 bg-primary/5' : 'hover:bg-muted',
                  )}
                >
                  <span>{t(`roles.${role}`)}</span>
                  {switching === role ? (
                    <Loader2 className="h-4 w-4 animate-spin text-muted-foreground" />
                  ) : active ? (
                    <Badge variant="success" className="gap-1">
                      <Check className="h-3 w-3" />
                      {t('common.selected')}
                    </Badge>
                  ) : (
                    <span className="text-xs text-muted-foreground">{t('topbar.switchRole')}</span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </DialogContent>
    </Dialog>
  );
}
