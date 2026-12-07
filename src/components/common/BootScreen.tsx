import { Loader2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/layout/BrandMark';

export function BootScreen() {
  const { t } = useTranslation();
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-4 bg-background px-6 text-center">
      <BrandMark className="h-12 w-12" />
      <div className="space-y-1">
        <p className="text-sm font-semibold tracking-tight">{t('app.shortName')}</p>
        <p className="text-xs text-muted-foreground">{t('app.portal')}</p>
      </div>
      <div className="flex items-center gap-2 text-xs text-muted-foreground" aria-busy="true">
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        <span className="sr-only">{t('common.loading')}</span>
        {t('common.loading')}
      </div>
    </div>
  );
}
