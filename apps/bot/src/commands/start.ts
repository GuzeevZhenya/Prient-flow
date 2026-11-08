import type { createServiceRoleClient } from "@prient-flow/database";
import type { BotConfig } from "../config";
import { linkClientByTrackingToken } from "../lib/linkClientByTrackingToken";
import { parseTrackPayload } from "../lib/parseTrackPayload";
import { resolveBotRole } from "../lib/roles";
import type { BotContext } from "../session";

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

export async function handleStart(
  ctx: BotContext,
  deps: { supabase: ServiceClient; config: BotConfig },
): Promise<void> {
  const chatId = ctx.chat?.id;
  if (chatId == null) return;

  const payload = typeof ctx.match === "string" ? ctx.match : undefined;
  const token = parseTrackPayload(payload);

  if (token) {
    const linked = await linkClientByTrackingToken({
      supabase: deps.supabase,
      token,
      chatId,
      username: ctx.from?.username,
    });

    if (!linked.ok) {
      await ctx.reply(
        linked.reason === "not_found"
          ? "Ссылка на заказ не найдена. Попросите мастерскую прислать новую."
          : `Не удалось привязать чат: ${linked.message}`,
      );
      return;
    }

    await ctx.reply(
      `Готово: чат привязан к клиенту «${linked.clientName}» (заказ ${linked.orderNumber}).\n` +
        "Статус заказа можно будет смотреть командой /status — скоро.",
    );
  }

  const role = await resolveBotRole({
    chatId,
    masterChatIds: deps.config.masterChatIds,
    supabase: deps.supabase,
  });
  const session = await ctx.session;
  session.role = role;

  if (token) return;

  if (role.kind === "master") {
    await ctx.reply("Привет, мастер. Пульт цеха подключим в следующем спринте. /help — команды.");
    return;
  }
  if (role.kind === "client") {
    await ctx.reply(
      `Привет, ${role.name}! Этот чат привязан к вашему профилю в мастерской. /help — команды.`,
    );
    return;
  }

  await ctx.reply(
    "Привет! Я бот Prient-flow.\n" +
      "Откройте ссылку от мастерской вида t.me/<бот>?start=track_<токен>, чтобы привязать заказ.\n" +
      "/help — список команд.",
  );
}
