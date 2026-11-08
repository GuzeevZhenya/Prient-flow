import { Bot, lazySession } from "grammy";
import { conversations, createConversation } from "@grammyjs/conversations";
import { createServiceRoleClient } from "@prient-flow/database";
import type { BotConfig } from "./config";
import { handleHelp } from "./commands/help";
import { handleStart } from "./commands/start";
import { createQuoteConversation } from "./conversations/quoteConversation";
import { createSessionStorage, initialSession, type BotContext } from "./session";

export function createBot(config: BotConfig): Bot<BotContext> {
  const supabase = createServiceRoleClient(config.supabaseUrl, config.serviceRoleKey);
  const bot = new Bot<BotContext>(config.botToken);

  bot.use(
    lazySession({
      initial: initialSession,
      storage: createSessionStorage(config),
    }),
  );
  bot.use(conversations());
  bot.use(
    createConversation(
      createQuoteConversation({
        supabase,
        workspaceSlug: config.quoteWorkspaceSlug,
        botToken: config.botToken,
      }),
      "quote",
    ),
  );

  bot.command("start", (ctx) => handleStart(ctx, { supabase, config }));
  bot.command("help", (ctx) => handleHelp(ctx));
  bot.command("quote", async (ctx) => {
    await ctx.conversation.enter("quote");
  });
  bot.command("cancel", async (ctx) => {
    await ctx.conversation.exit();
    await ctx.reply("Ок, вышел из диалога.");
  });

  bot.on("message", async (ctx) => {
    if (ctx.message.text?.startsWith("/")) {
      await ctx.reply("Не знаю эту команду. Наберите /help.");
    }
  });

  bot.catch((error) => {
    console.error("[bot] unhandled", error);
  });

  return bot;
}
