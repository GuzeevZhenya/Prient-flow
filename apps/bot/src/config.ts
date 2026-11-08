import { z } from "zod";

const envSchema = z.object({
  TELEGRAM_BOT_TOKEN: z.string().min(1, "TELEGRAM_BOT_TOKEN обязателен"),
  SUPABASE_URL: z.string().url().optional(),
  VITE_SUPABASE_URL: z.string().url().optional(),
  SUPABASE_SERVICE_ROLE_KEY: z.string().min(1, "SUPABASE_SERVICE_ROLE_KEY обязателен"),
  UPSTASH_REDIS_REST_URL: z.string().url().optional(),
  UPSTASH_REDIS_REST_TOKEN: z.string().optional(),
  MASTER_TELEGRAM_CHAT_IDS: z.string().optional(),
  QUOTE_WORKSPACE_SLUG: z.string().optional(),
});

export type BotConfig = {
  botToken: string;
  supabaseUrl: string;
  serviceRoleKey: string;
  redisUrl: string | null;
  redisToken: string | null;
  masterChatIds: Set<number>;
  quoteWorkspaceSlug: string | null;
};

export function loadConfig(env: NodeJS.ProcessEnv = process.env): BotConfig {
  const parsed = envSchema.safeParse(env);
  if (!parsed.success) {
    const message = parsed.error.issues.map((issue) => issue.message).join("; ");
    throw new Error(`Конфиг бота: ${message}`);
  }

  const supabaseUrl = parsed.data.SUPABASE_URL ?? parsed.data.VITE_SUPABASE_URL;
  if (!supabaseUrl) {
    throw new Error("Конфиг бота: нужен SUPABASE_URL или VITE_SUPABASE_URL");
  }

  const masterChatIds = new Set(
    (parsed.data.MASTER_TELEGRAM_CHAT_IDS ?? "")
      .split(",")
      .map((part) => part.trim())
      .filter(Boolean)
      .map((part) => Number(part))
      .filter((id) => Number.isFinite(id) && Number.isInteger(id)),
  );

  const redisUrl = parsed.data.UPSTASH_REDIS_REST_URL ?? null;
  const redisToken = parsed.data.UPSTASH_REDIS_REST_TOKEN ?? null;
  if ((redisUrl && !redisToken) || (!redisUrl && redisToken)) {
    throw new Error("Конфиг бота: UPSTASH_REDIS_REST_URL и TOKEN задаются вместе");
  }

  return {
    botToken: parsed.data.TELEGRAM_BOT_TOKEN,
    supabaseUrl,
    serviceRoleKey: parsed.data.SUPABASE_SERVICE_ROLE_KEY,
    redisUrl,
    redisToken,
    masterChatIds,
    quoteWorkspaceSlug: parsed.data.QUOTE_WORKSPACE_SLUG?.trim() || null,
  };
}
