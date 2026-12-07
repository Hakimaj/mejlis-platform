import { useTranslation } from 'react-i18next';

const APP_VERSION = '1.0.0';

export function AppFooter() {
  const { t } = useTranslation();
  return (
    <footer className="border-t bg-background px-4 py-4 text-xs text-muted-foreground sm:px-6 lg:px-8">
      <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-1 sm:flex-row sm:items-center">
        <p className="truncate">{t('app.name')}</p>
        <p>{t('app.footer', { version: APP_VERSION })}</p>
      </div>
    </footer>
  );
}
