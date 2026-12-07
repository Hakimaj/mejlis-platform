import type { ReactNode } from 'react';
import { CheckCircle2, Languages, Moon, Sun } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { BrandMark } from '@/components/layout/BrandMark';
import { Button } from '@/components/ui/button';
import { useUiStore } from '@/stores/ui';

interface AuthShellProps {
  children: ReactNode;
}

const FEATURES = [
  'auth.login.featureRegistry',
  'auth.login.featurePeople',
  'auth.login.featureFinance',
];

const APP_VERSION = '1.0.0';

export function AuthShell({ children }: AuthShellProps) {
  const { t } = useTranslation();
  const theme = useUiStore((state) => state.theme);
  const toggleTheme = useUiStore((state) => state.toggleTheme);
  const language = useUiStore((state) => state.language);
  const setLanguage = useUiStore((state) => state.setLanguage);

  return (
    <div className="grid min-h-dvh bg-background lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-primary text-primary-foreground lg:flex lg:flex-col">
        <div className="bg-geometric absolute inset-0" aria-hidden="true" />
        <div
          className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10"
          aria-hidden="true"
        />
        <div className="relative flex flex-1 flex-col justify-between p-10 xl:p-14">
          <div className="flex items-center gap-3">
            <BrandMark className="bg-white/10 ring-1 ring-white/15" />
            <div>
              <p className="text-sm font-semibold tracking-tight">{t('app.shortName')}</p>
              <p className="text-[11px] text-primary-foreground/70">{t('app.portal')}</p>
            </div>
          </div>

          <div className="max-w-lg space-y-6">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3 py-1 text-[11px] font-medium text-primary-foreground/85">
              <span className="h-1.5 w-1.5 rounded-full bg-accent" aria-hidden="true" />
              {t('auth.login.brandWelcome')}
            </span>
            <h1 className="text-balance text-4xl font-semibold leading-tight tracking-tight xl:text-[2.75rem]">
              {t('app.name')}
            </h1>
            <p className="max-w-md text-sm leading-relaxed text-primary-foreground/75">
              {t('auth.login.brandDescription')}
            </p>
            <ul className="space-y-2.5">
              {FEATURES.map((key) => (
                <li key={key} className="flex items-center gap-2.5 text-sm text-primary-foreground/85">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-accent" aria-hidden="true" />
                  {t(key)}
                </li>
              ))}
            </ul>
          </div>

          <div className="flex items-center justify-between gap-4 text-[11px] text-primary-foreground/60">
            <span>{t('app.tagline')}</span>
            <span>v{APP_VERSION}</span>
          </div>
        </div>
      </aside>

      <main className="relative flex min-h-dvh flex-col">
        <div className="absolute right-3 top-3 z-10 flex items-center gap-1">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => setLanguage(language === 'am' ? 'en' : 'am')}
            aria-label={t('topbar.language')}
            className="gap-1.5"
          >
            <Languages className="h-4 w-4" />
            <span className="text-xs font-semibold">{language === 'am' ? 'አማ' : 'EN'}</span>
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            onClick={toggleTheme}
            aria-label={theme === 'dark' ? t('topbar.themeLight') : t('topbar.themeDark')}
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </Button>
        </div>

        <div className="flex items-center gap-2.5 px-5 pt-5 lg:hidden">
          <BrandMark className="h-9 w-9" />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{t('app.shortName')}</p>
            <p className="truncate text-[11px] text-muted-foreground">{t('app.portal')}</p>
          </div>
        </div>

        <div className="flex flex-1 items-center justify-center px-4 py-8 sm:px-8 lg:px-10">
          <div className="w-full max-w-md">{children}</div>
        </div>

        <footer className="px-5 pb-5 text-center text-[11px] text-muted-foreground">
          {t('app.footer', { version: APP_VERSION })}
        </footer>
      </main>
    </div>
  );
}
