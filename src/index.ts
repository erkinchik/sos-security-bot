import { createBot } from './bot';
import { config } from './config';

async function main() {
  const bot = createBot();

  process.once('SIGINT', () => bot.stop('SIGINT'));
  process.once('SIGTERM', () => bot.stop('SIGTERM'));

  // eslint-disable-next-line no-console
  console.log(
    `[bot] starting (backend=${config.backendUrl}, log=${config.logLevel})`,
  );
  await bot.launch();
}

main().catch((err) => {
  // eslint-disable-next-line no-console
  console.error('[bot] fatal:', err);
  process.exit(1);
});
