// Access token lives strictly in JS memory (never localStorage or sessionStorage).
// Session persistence across page reloads relies on the backend's HttpOnly refresh cookie.

let inMemoryAccessToken: string | null = null;
const listeners = new Set<(token: string | null) => void>();

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function setAccessToken(token: string | null) {
  inMemoryAccessToken = token;
  for (const listener of listeners) {
    listener(token);
  }
}

export function subscribeAccessToken(listener: (token: string | null) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}
