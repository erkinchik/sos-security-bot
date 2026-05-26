import axios, { AxiosError } from 'axios';
import { config } from './config';

const http = axios.create({
  baseURL: config.backendUrl,
  timeout: 10_000,
  headers: {
    'X-Bot-Secret': config.backendBotSecret,
    'Content-Type': 'application/json',
  },
});

export type ConfirmInput = {
  token: string;
  phone: string;
  telegramId: string;
  telegramUsername?: string;
};

export type ConfirmResult =
  | { ok: true }
  | { ok: false; status: number; message: string };

export async function confirmVerification(
  input: ConfirmInput,
): Promise<ConfirmResult> {
  try {
    // eslint-disable-next-line no-console
    console.log('[bot] POST', config.backendUrl + '/auth/telegram/verify/confirm', {
      telegramId: input.telegramId,
      phone: input.phone,
      tokenLen: input.token.length,
    });
    await http.post('/auth/telegram/verify/confirm', input);
    return { ok: true };
  } catch (err) {
    const e = err as AxiosError<{ message?: string | string[] }>;
    const status = e.response?.status ?? 0;
    const raw = e.response?.data?.message;
    const message = Array.isArray(raw) ? raw.join(', ') : raw ?? e.message;
    // eslint-disable-next-line no-console
    console.error('[bot] confirm failed:', {
      status,
      message,
      code: e.code,
      url: e.config?.baseURL,
      responseBody: e.response?.data,
    });
    return { ok: false, status, message };
  }
}
