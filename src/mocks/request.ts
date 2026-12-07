import { delay, HttpResponse } from 'msw';
import type { MockUser } from './seed/users';
import { findUserById } from './db';

export async function simulateLatency() {
  await delay(300 + Math.floor(Math.random() * 400));
}

export function isErrorSimulationOn(): boolean {
  if (typeof localStorage === 'undefined') return false;
  try {
    const raw = localStorage.getItem('majlis-ui');
    if (!raw) return false;
    const parsed = JSON.parse(raw) as { state?: { simulateErrors?: boolean } };
    return Boolean(parsed.state?.simulateErrors);
  } catch {
    return false;
  }
}

export function maybeFail(): Response | null {
  if (!isErrorSimulationOn()) return null;
  if (Math.random() > 0.3) return null;
  return HttpResponse.json(
    { message: 'SIMULATED_ERROR', code: 'SIMULATED_ERROR' },
    { status: 503 },
  );
}

export function getAuthUser(request: Request): MockUser | null {
  const header = request.headers.get('Authorization');
  if (!header?.startsWith('Bearer ')) return null;
  const token = header.slice('Bearer '.length);
  if (!token.startsWith('mock-token-')) return null;
  return findUserById(token.slice('mock-token-'.length)) ?? null;
}

export function unauthorized(): Response {
  return HttpResponse.json({ message: 'UNAUTHORIZED', code: 'UNAUTHORIZED' }, { status: 401 });
}

export function forbidden(): Response {
  return HttpResponse.json({ message: 'FORBIDDEN', code: 'FORBIDDEN' }, { status: 403 });
}

export function notFound(): Response {
  return HttpResponse.json({ message: 'NOT_FOUND', code: 'NOT_FOUND' }, { status: 404 });
}

export function badRequest(code: string): Response {
  return HttpResponse.json({ message: code, code }, { status: 400 });
}
