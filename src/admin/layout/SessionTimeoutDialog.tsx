import { useNavigate } from 'react-router-dom';
import { Clock3 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { useAuthStore } from '@/stores/auth';
import { adminPath } from '@/lib/admin-path';

interface SessionTimeoutDialogProps {
  open: boolean;
  secondsLeft: number;
  onStay: () => void;
}

export function SessionTimeoutDialog({ open, secondsLeft, onStay }: SessionTimeoutDialogProps) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const logout = useAuthStore((state) => state.logout);

  return (
    <Dialog open={open}>
      <DialogContent hideClose onInteractOutside={(event) => event.preventDefault()}>
        <DialogHeader>
          <div className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-warning/10 text-warning">
            <Clock3 className="h-5 w-5" aria-hidden="true" />
          </div>
          <DialogTitle>{t('session.title')}</DialogTitle>
          <DialogDescription>
            {t('session.description', { seconds: secondsLeft })}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={async () => {
              await logout();
              navigate(adminPath('/login'), { replace: true });
            }}
          >
            {t('session.logoutNow')}
          </Button>
          <Button type="button" onClick={onStay} autoFocus>
            {t('session.stay')}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
