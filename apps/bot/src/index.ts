import { loadConfig } from "./config";
import { createBot } from "./createBot";

async function main(): Promise<void> {
  const config = loadConfig();
  const bot = createBot(config);

  console.log("@prient-flow/bot: запуск long polling…");
  await bot.start({
    onStart: (info) => {
      console.log(`@prient-flow/bot: @${info.username} готов`);
    },
  });
}

main().catch((error: unknown) => {
  console.error("@prient-flow/bot: аварийный выход", error);
  process.exitCode = 1;
});
