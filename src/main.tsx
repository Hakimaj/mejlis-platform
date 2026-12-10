import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@/styles/globals.css';
import '@/lib/i18n';
import App from './App';
import { HelmetProvider } from 'react-helmet-async';

async function bootstrap() {
  if (import.meta.env.VITE_USE_MOCKS === 'true') {
    try {
      const { startMockServiceWorker } = await import('@/mocks/browser');
      await startMockServiceWorker();
    } catch (error) {
      console.error('Failed to start the mock API service worker.', error);
    }
  }

  createRoot(document.getElementById('root')!).render(
    <StrictMode>
      <HelmetProvider>
        <App />
      </HelmetProvider>
    </StrictMode>,
  );
}

void bootstrap();
