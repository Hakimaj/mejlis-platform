import { http, HttpResponse } from 'msw';
import type { Session } from '@/types/api';
import type { Role } from '@/types';
import { db, appendAudit } from '../db';
import { DEMO_PASSWORD, toPublicUser, type MockUser } from '../seed/users';
import { normalizePhone } from '@/lib/phone';
import {
  badRequest,
  getAuthUser,
  simulateLatency,
  unauthorized,
} from '../request';

function sessionFor(user: MockUser): Session {
  return {
    user: toPublicUser(user),
    accessToken: `mock-token-${user.id}`,
    refreshToken: `mock-refresh-${user.id}`,
  };
}

function findUserByIdentifier(identifier: string) {
  const email = identifier.trim().toLowerCase();
  const phone = normalizePhone(identifier);
  return db.users.find(
    (user) =>
      user.email.toLowerCase() === email || (phone !== null && normalizePhone(user.phone) === phone),
  );
}

function recordLogin(user: MockUser, method: string) {
  user.lastLoginAt = new Date().toISOString();
  appendAudit({
    userId: user.id,
    action: `auth.${method}`,
    entityType: 'user',
    entityId: user.id,
  });
}

export const authHandlers = [
  http.post('/api/auth/login', async ({ request }) => {
    await simulateLatency();
    const body = (await request.json()) as {
      identifier?: string;
      password?: string;
      rememberMe?: boolean;
    };
    if (!body.identifier || !body.password) return badRequest('MISSING_CREDENTIALS');
    const user = findUserByIdentifier(body.identifier);
    if (!user || user.password !== body.password || !user.isActive) {
      return HttpResponse.json(
        { message: 'INVALID_CREDENTIALS', code: 'INVALID_CREDENTIALS' },
        { status: 401 },
      );
    }

    recordLogin(user, 'login');
    return HttpResponse.json(sessionFor(user));
  }),

  http.post('/api/auth/refresh', async ({ request }) => {
    const body = (await request.json()) as { refreshToken?: string };
    if (!body.refreshToken?.startsWith('mock-refresh-')) return unauthorized();
    const userId = body.refreshToken.slice('mock-refresh-'.length);
    const user = db.users.find((item) => item.id === userId);
    if (!user || !user.isActive) return unauthorized();
    return HttpResponse.json(sessionFor(user));
  }),

  http.post('/api/auth/dev-login', async ({ request }) => {
    await simulateLatency();
    const body = (await request.json()) as { role?: Role };
    const user = db.users.find((item) => item.role === body.role && item.isActive);
    if (!user) return badRequest('UNKNOWN_ROLE');
    recordLogin(user, 'dev_login');
    return HttpResponse.json(sessionFor(user));
  }),

  http.get('/api/auth/dev-users', async () => {
    await simulateLatency();
    return HttpResponse.json(
      db.users.map((user) => ({
        role: user.role,
        name: user.name,
        email: user.email,
        password: DEMO_PASSWORD,
      })),
    );
  }),

  http.get('/api/me', async ({ request }) => {
    const user = getAuthUser(request);
    if (!user) return unauthorized();
    await simulateLatency();
    return HttpResponse.json(toPublicUser(user));
  }),

  http.post('/api/auth/logout', async () => {
    await simulateLatency();
    return new HttpResponse(null, { status: 204 });
  }),

  http.post('/api/auth/forgot-password', async () => {
    await simulateLatency();
    return HttpResponse.json({ sent: true });
  }),

  http.post('/api/auth/reset-password', async () => {
    await simulateLatency();
    return HttpResponse.json({ reset: true });
  }),
];
