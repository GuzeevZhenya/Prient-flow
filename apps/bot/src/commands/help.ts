import type { BotContext } from "../session";

const HELP_TEXT = [
  "Prient-flow — бот мастерской.",
  "",
  "/start — приветствие; deep-link track_<токен> привязывает заказ к этому чату",
  "/help — эта справка",
  "",
  "Режим мастера (статусы, склад) и клиентские уведомления появятся в следующих спринтах.",
].join("\n");

export async function handleHelp(ctx: BotContext): Promise<void> {
  await ctx.reply(HELP_TEXT);
}
