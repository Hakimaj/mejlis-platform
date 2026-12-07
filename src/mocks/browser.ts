import { setupWorker } from 'msw/browser';
import { handlers } from './handlers';

export const worker = setupWorker(...handlers);

export async function startMockServiceWorker() {
  return worker.start({
    serviceWorker: { url: '/mockServiceWorker.js' },
    quiet: true,
  });
}
