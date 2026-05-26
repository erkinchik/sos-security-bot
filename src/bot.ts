import path from 'path';
import { Markup, Telegraf } from 'telegraf';
import { config } from './config';
import { rememberToken, takeToken } from './tokenStore';
import { confirmVerification } from './backendClient';

const TOKEN_LENGTH = 64;
const HEX_RE = /^[a-f0-9]+$/i;
const LOGO_PATH = path.join(__dirname, '..', 'assets', 'logo.png');

export function createBot(): Telegraf {
  const bot = new Telegraf(config.botToken);

  bot.start(async (ctx) => {
    const payload = ctx.startPayload?.trim();

    if (!payload || payload.length !== TOKEN_LENGTH || !HEX_RE.test(payload)) {
      await ctx.reply(
        'Привет! Этот бот подтверждает номер телефона для SOS Security. ' +
          'Откройте бота через приложение — там будет специальная ссылка.',
      );
      return;
    }

    rememberToken(ctx.chat.id, payload);

    const keyboard = Markup.keyboard([
      Markup.button.contactRequest('📱 Поделиться номером'),
    ])
      .oneTime()
      .resize();

    await ctx.replyWithPhoto(
      { source: LOGO_PATH },
      {
        caption:
          'SOS Security\n\n' +
          'Чтобы подтвердить номер телефона, нажмите кнопку ниже.\n' +
          'Telegram передаст нам ваш номер автоматически — вводить ничего не нужно.',
        reply_markup: keyboard.reply_markup,
      },
    );
  });

  bot.on('contact', async (ctx) => {
    const from = ctx.from;
    const contact = ctx.message.contact;

    if (!from || !contact) return;

    // Anti-spoofing: Telegram allows forwarding someone else's contact card,
    // but a forwarded contact has a different user_id (or none). We only
    // accept contacts that belong to the sender.
    if (contact.user_id !== from.id) {
      await ctx.reply(
        '❌ Поделитесь, пожалуйста, своим собственным номером — кнопкой ниже.',
        Markup.keyboard([
          Markup.button.contactRequest('📱 Поделиться номером'),
        ])
          .oneTime()
          .resize(),
      );
      return;
    }

    const token = takeToken(ctx.chat.id);
    if (!token) {
      await ctx.reply(
        'Сессия подтверждения истекла. Откройте ссылку из приложения заново.',
        Markup.removeKeyboard(),
      );
      return;
    }

    const phone = normalizePhone(contact.phone_number);

    const result = await confirmVerification({
      token,
      phone,
      telegramId: String(from.id),
      telegramUsername: from.username ?? undefined,
    });

    // eslint-disable-next-line no-console
    console.log('[bot] confirm result:', JSON.stringify(result));

    if (result.ok) {
      await ctx.reply(
        '✅ Номер подтверждён. Возвращайтесь в приложение.',
        Markup.removeKeyboard(),
      );
      return;
    }

    // Surface the backend's reason (e.g. "Phone mismatch") so the user knows
    // whether to retry or fix something in the app.
    await ctx.reply(
      `Не удалось подтвердить номер: ${result.message}.\n` +
        'Попробуйте ещё раз через приложение.',
      Markup.removeKeyboard(),
    );
  });

  bot.catch((err, ctx) => {
    // eslint-disable-next-line no-console
    console.error(`Bot error on ${ctx.updateType}:`, err);
  });

  return bot;
}

// Telegram contacts come back without a leading `+`. The backend expects
// strict +996XXXXXXXXX, so normalize here.
function normalizePhone(raw: string): string {
  const trimmed = raw.trim().replace(/\s+/g, '');
  return trimmed.startsWith('+') ? trimmed : `+${trimmed}`;
}
