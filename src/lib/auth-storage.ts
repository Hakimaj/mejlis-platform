const REFRESH_TOKEN_KEY = 'majlis.refreshToken';

export function saveRefreshToken(token: string, rememberMe: boolean) {
  clearRefreshToken();
  const storage = rememberMe ? localStorage : sessionStorage;
  storage.setItem(REFRESH_TOKEN_KEY, token);
}

export function readRefreshToken(): string | null {
  return localStorage.getItem(REFRESH_TOKEN_KEY) ?? sessionStorage.getItem(REFRESH_TOKEN_KEY);
}

export function isRemembered(): boolean {
  return localStorage.getItem(REFRESH_TOKEN_KEY) !== null;
}

export function clearRefreshToken() {
  localStorage.removeItem(REFRESH_TOKEN_KEY);
  sessionStorage.removeItem(REFRESH_TOKEN_KEY);
}
