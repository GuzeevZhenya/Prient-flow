import type { createServiceRoleClient } from "@prient-flow/database";

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

export type BotRole =
  | { kind: "master" }
  | { kind: "client"; clientId: string; workspaceId: string; name: string }
  | { kind: "guest" };

export async function resolveBotRole(args: {
  chatId: number;
  masterChatIds: Set<number>;
  supabase: ServiceClient;
}): Promise<BotRole> {
  if (args.masterChatIds.has(args.chatId)) {
    return { kind: "master" };
  }

  const { data, error } = await args.supabase
    .from("clients")
    .select("id, workspace_id, name")
    .eq("telegram_chat_id", args.chatId)
    .limit(1)
    .maybeSingle();

  if (error) {
    throw new Error(`Не удалось определить роль: ${error.message}`);
  }

  if (!data) {
    return { kind: "guest" };
  }

  return {
    kind: "client",
    clientId: data.id,
    workspaceId: data.workspace_id,
    name: data.name,
  };
}
