export type AccessRole = 'visitor' | 'owner';

// Holds the server-issued access key session token strictly in JS memory
// (never persisted to localStorage or sessionStorage).
let currentAccessToken: string | null = null;
let currentAccessRole: AccessRole | null = null;
let currentSessionExpiresAt: number | null = null;
let onUnauthorizedCallback: ((message?: string) => void) | null = null;

export function getAccessToken(): string | null {
  return currentAccessToken;
}

export function getAccessRole(): AccessRole | null {
  return currentAccessRole;
}

export function getSessionExpiresAt(): number | null {
  return currentSessionExpiresAt;
}

export function setAccessToken(
  token: string | null,
  role: AccessRole | null = null,
  expiresAt: number | null = null,
): void {
  currentAccessToken = token;
  currentAccessRole = token ? role : null;
  currentSessionExpiresAt = token ? expiresAt : null;
}

export function clearAccessSession(): void {
  currentAccessToken = null;
  currentAccessRole = null;
  currentSessionExpiresAt = null;
}

export function setUnauthorizedHandler(handler: ((message?: string) => void) | null): void {
  onUnauthorizedCallback = handler;
}

export async function lockAccessSession(): Promise<void> {
  const token = currentAccessToken;
  currentAccessToken = null;
  currentAccessRole = null;
  currentSessionExpiresAt = null;
  if (token) {
    try {
      await globalThis.fetch('/api/access/logout', {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
    } catch {
      // Ignore network errors while locking
    }
  }
  onUnauthorizedCallback?.();
}

export async function apiFetch(input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
  const rawUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.pathname + input.search
        : input.url;

  const isSameOriginProtected =
    rawUrl.startsWith('/api/roblox/') || rawUrl.startsWith('/api/access/owner/');
  if (!isSameOriginProtected) {
    return globalThis.fetch(input, init);
  }

  const headers = new Headers(
    init?.headers ?? (input instanceof Request ? input.headers : undefined),
  );
  if (currentAccessToken) {
    headers.set('Authorization', `Bearer ${currentAccessToken}`);
  }

  const response = await globalThis.fetch(input, { ...init, headers });
  if (response.status === 401 && onUnauthorizedCallback) {
    currentAccessToken = null;
    currentAccessRole = null;
    onUnauthorizedCallback('Your key has expired or been revoked. Enter a valid key to continue.');
  }
  return response;
}

