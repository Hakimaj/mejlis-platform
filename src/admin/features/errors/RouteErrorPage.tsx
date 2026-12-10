import { Link, useRouteError } from 'react-router-dom';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/layout/BrandMark';
import { Button } from '@/components/ui/button';
import { adminPath } from '@/lib/admin-path';

export function RouteErrorPage() {
  const { t } = useTranslation();
  useRouteError();

  return (
    <div className="flex min-h-dvh flex-col items-center justify-center gap-5 bg-background px-6 text-center">
      <BrandMark className="h-12 w-12" />
      <div className="flex h-12 w-12 items-center justify-center rounded-full bg-destructive/10 text-destructive">
        <AlertTriangle className="h-6 w-6" aria-hidden="true" />
      </div>
      <div className="space-y-1.5">
        <h1 className="text-xl font-semibold">{t('errors.boundaryTitle')}</h1>
        <p className="max-w-md text-sm text-muted-foreground">{t('errors.boundaryDescription')}</p>
      </div>
      <div className="flex flex-wrap justify-center gap-2">
        <Button type="button" onClick={() => window.location.reload()}>
          <RotateCw className="h-4 w-4" />
          {t('errors.reload')}
        </Button>
        <Button asChild variant="outline">
          <Link to={adminPath()}>{t('errors.goHome')}</Link>
        </Button>
      </div>
    </div>
  );
}
