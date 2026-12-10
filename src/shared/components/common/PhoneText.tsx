import { useEffect, useState } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { toast } from 'sonner';
import { useMutation } from '@tanstack/react-query';
import { auditApi } from '@/api/search';
import { usePermissions } from '@/hooks/use-permissions';
import { formatPhone, maskPhone } from '@/lib/phone';
import { cn } from '@/lib/utils';

interface PhoneTextProps {
  phone?: string;
  personId: string;
  className?: string;
}

export function PhoneText({ phone, personId, className }: PhoneTextProps) {
  const { t } = useTranslation();
  const { can } = usePermissions();
  const allowed = can('person.view_contact');
  const [revealed, setRevealed] = useState(false);

  const revealMutation = useMutation({
    mutationFn: () => auditApi.logReveal({ personId, field: 'phone' }),
    onSuccess: () => {
      setRevealed(true);
      toast.success(t('privacy.logged'));
    },
    onError: () => toast.error(t('errors.genericDescription')),
  });

  useEffect(() => {
    if (!revealed) return;
    const timeout = setTimeout(() => setRevealed(false), 30_000);
    return () => clearTimeout(timeout);
  }, [revealed]);

  if (!phone) {
    return <span className={cn('text-muted-foreground', className)}>{t('privacy.noPhone')}</span>;
  }

  return (
    <span className={cn('inline-flex items-center gap-1.5', className)}>
      <span dir="ltr" className="tabular-nums" title={revealed ? undefined : t('privacy.phoneHidden')}>
        {revealed ? formatPhone(phone) : maskPhone(phone)}
      </span>
      {allowed && (
        <button
          type="button"
          aria-label={revealed ? t('privacy.hide') : t('privacy.reveal')}
          aria-pressed={revealed}
          disabled={revealMutation.isPending}
          onClick={() => {
            if (revealed) setRevealed(false);
            else revealMutation.mutate();
          }}
          className="rounded-sm p-0.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50"
        >
          {revealed ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
        </button>
      )}
    </span>
  );
}
