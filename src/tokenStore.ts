const TOKEN_TTL_MS = 10 * 60 * 1000;

type Entry = { token: string; expiresAt: number };

const store = new Map<number, Entry>();

export function rememberToken(chatId: number, token: string): void {
  store.set(chatId, { token, expiresAt: Date.now() + TOKEN_TTL_MS });
}

export function takeToken(chatId: number): string | null {
  const entry = store.get(chatId);
  if (!entry) return null;
  store.delete(chatId);
  if (entry.expiresAt < Date.now()) return null;
  return entry.token;
}

// Periodic sweep so expired entries don't pile up if a user opens the bot
// and never shares their contact.
setInterval(() => {
  const now = Date.now();
  for (const [chatId, entry] of store.entries()) {
    if (entry.expiresAt < now) store.delete(chatId);
  }
}, 60 * 1000).unref();
