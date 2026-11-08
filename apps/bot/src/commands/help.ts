import type { BotContext } from "../session";

const HELP_TEXT = [
  "Prient-flow — бот мастерской.",
  "",
  "/start — приветствие; deep-link track_<токен> привязывает заказ к этому чату",
  "/quote — оценка цены по STL (эвристика)",
  "/cancel — выйти из диалога",
  "/help — эта справка",
].join("\n");

export async function handleHelp(ctx: BotContext): Promise<void> {
  await ctx.reply(HELP_TEXT);
}
