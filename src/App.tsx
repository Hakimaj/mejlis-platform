import { useEffect } from 'react';
import { QueryClientProvider } from '@tanstack/react-query';
import { RouterProvider } from 'react-router-dom';
import { queryClient } from '@/lib/query-client';
import { router } from '@/routes/router';
import i18n from '@/lib/i18n';
import { useAuthStore } from '@/stores/auth';
import { useUiStore } from '@/stores/ui';
import { TooltipProvider } from '@/components/ui/tooltip';
import { Toaster } from '@/components/ui/sonner';
import { BootScreen } from '@/components/common/BootScreen';
import { AppErrorBoundary } from '@/components/common/AppErrorBoundary';

function AppEffects() {
  const theme = useUiStore((state) => state.theme);
  const density = useUiStore((state) => state.density);
  const language = useUiStore((state) => state.language);
  const status = useAuthStore((state) => state.status);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    document.documentElement.style.colorScheme = theme;
  }, [theme]);

  useEffect(() => {
    document.documentElement.dataset.density = density;
  }, [density]);

  useEffect(() => {
    void i18n.changeLanguage(language);
    const updateTitle = () => {
      document.title = `${i18n.t('app.shortName')} · ${i18n.t('app.portal')}`;
    };
    updateTitle();
    i18n.on('languageChanged', updateTitle);
    return () => i18n.off('languageChanged', updateTitle);
  }, [language]);

  useEffect(() => {
    void useAuthStore.getState().initialize();
  }, []);

  useEffect(() => {
    const onUnauthorized = () => {
      useAuthStore.getState().forceLogout();
      queryClient.clear();
    };
    window.addEventListener('majlis:unauthorized', onUnauthorized);
    return () => window.removeEventListener('majlis:unauthorized', onUnauthorized);
  }, []);

  useEffect(() => {
    if (status === 'unauthenticated') queryClient.clear();
  }, [status]);

  return null;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider delayDuration={200}>
        <AppEffects />
        <AppErrorBoundary>
          <RouterProvider router={router} fallbackElement={<BootScreen />} />
        </AppErrorBoundary>
        <Toaster />
      </TooltipProvider>
    </QueryClientProvider>
  );
}
