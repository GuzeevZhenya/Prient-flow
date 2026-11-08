import { Context, MemorySessionStorage, type LazySessionFlavor, type StorageAdapter } from "grammy";
import { Redis } from "@upstash/redis";
import type { ConversationFlavor } from "@grammyjs/conversations";
import type { BotConfig } from "./config";
import type { BotRole } from "./lib/roles";

export type SessionData = {
  role: BotRole | null;
};

export type BotContext = ConversationFlavor<Context & LazySessionFlavor<SessionData>>;

export function createSessionStorage(config: BotConfig): StorageAdapter<SessionData> {
  if (!config.redisUrl || !config.redisToken) {
    console.warn("[bot] Upstash Redis не задан — сессии в памяти (только для локальной отладки)");
    return new MemorySessionStorage<SessionData>();
  }

  const redis = new Redis({
    url: config.redisUrl,
    token: config.redisToken,
  });

  return {
    async read(key) {
      const value = await redis.get<SessionData>(key);
      return value ?? undefined;
    },
    async write(key, value) {
      await redis.set(key, value);
    },
    async delete(key) {
      await redis.del(key);
    },
  };
}

export function initialSession(): SessionData {
  return { role: null };
}
