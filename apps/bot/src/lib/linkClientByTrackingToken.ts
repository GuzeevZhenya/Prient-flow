import type { createServiceRoleClient } from "@prient-flow/database";

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

export type LinkClientResult =
  | { ok: true; clientName: string; orderNumber: string }
  | { ok: false; reason: "not_found" | "no_client" | "db_error"; message: string };

/**
 * Привязывает telegram_chat_id к клиенту заказа по public_tracking_token.
 */
export async function linkClientByTrackingToken(args: {
  supabase: ServiceClient;
  token: string;
  chatId: number;
  username: string | undefined;
}): Promise<LinkClientResult> {
  const { data: order, error: orderError } = await args.supabase
    .from("orders")
    .select("id, order_number, client_id, clients ( id, name )")
    .eq("public_tracking_token", args.token)
    .maybeSingle();

  if (orderError) {
    return { ok: false, reason: "db_error", message: orderError.message };
  }
  if (!order) {
    return { ok: false, reason: "not_found", message: "Ссылка недействительна или устарела" };
  }
  if (!order.client_id) {
    return { ok: false, reason: "no_client", message: "У заказа нет клиента для привязки" };
  }

  const clientRow = Array.isArray(order.clients) ? order.clients[0] : order.clients;
  const { error: updateError } = await args.supabase
    .from("clients")
    .update({
      telegram_chat_id: args.chatId,
      telegram_username: args.username ?? null,
    })
    .eq("id", order.client_id);

  if (updateError) {
    return { ok: false, reason: "db_error", message: updateError.message };
  }

  return {
    ok: true,
    clientName: clientRow?.name ?? "клиент",
    orderNumber: order.order_number,
  };
}
