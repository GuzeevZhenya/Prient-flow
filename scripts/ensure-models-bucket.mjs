/**
 * Создаёт бакет Storage `models` (как миграция 3.2).
 * Читает .env / apps/web/.env: SUPABASE_URL|VITE_SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY.
 *
 * Запуск из корня репо: node scripts/ensure-models-bucket.mjs
 */
import { createRequire } from "node:module";
import { readFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";

const require = createRequire(resolve(process.cwd(), "packages/database/package.json"));
const { createClient } = require("@supabase/supabase-js");

function loadEnvFile(path) {
  if (!existsSync(path)) return;
  for (const line of readFileSync(path, "utf8").split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq <= 0) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1);
    }
    if (!(key in process.env) || process.env[key] === "") {
      process.env[key] = value;
    }
  }
}

loadEnvFile(resolve(process.cwd(), ".env"));
loadEnvFile(resolve(process.cwd(), "apps/web/.env"));

const url = process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error("Нужны SUPABASE_URL (или VITE_SUPABASE_URL) и SUPABASE_SERVICE_ROLE_KEY в .env");
  process.exit(1);
}

const admin = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function main() {
  const { data: buckets, error: listError } = await admin.storage.listBuckets();
  if (listError) {
    throw new Error(`listBuckets: ${listError.message}`);
  }

  const exists = (buckets ?? []).some((b) => b.id === "models" || b.name === "models");
  if (exists) {
    console.log("OK: бакет models уже есть.");
    return;
  }

  const { error } = await admin.storage.createBucket("models", {
    public: false,
    fileSizeLimit: 52_428_800,
    allowedMimeTypes: [
      "model/stl",
      "application/sla",
      "application/octet-stream",
      "text/plain",
      "image/png",
      "image/jpeg",
    ],
  });

  if (error) {
    throw new Error(`createBucket: ${error.message}`);
  }

  console.log("OK: бакет models создан.");
  console.log(
    "Если upload упрётся в RLS — в SQL Editor выполни supabase/migrations/20261108095308_models_storage.sql",
  );
}

main().catch((error) => {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
