# HANDOFF — перенос на другой компьютер

Чеклист, чтобы открыть Cursor в этом репо и сразу идти в **Спринт 4.2**.

## 1. Клон и ветка

```bash
git clone https://github.com/GuzeevZhenya/Prient-flow.git
cd Prient-flow
git fetch origin
git checkout feature/bot-skeleton
```

На этой ветке: спринты 1.x–4.1. Актуальное состояние — `AGENTS.md`.

## 2. Софт

Node ≥ 20, pnpm, Cursor; для бота — `TELEGRAM_BOT_TOKEN`, Supabase service role,
опционально Upstash Redis и `MASTER_TELEGRAM_CHAT_IDS`.

## 3. Установка

```bash
pnpm install
pnpm --filter @prient-flow/bot test
pnpm --filter @prient-flow/bot dev
```

Скопируй `.env.example` → `.env`, заполни токены.

## 4. Промпт агенту

```
Читай AGENTS.md и .docs/memory-sprint-4.2.md.
Делай Спринт 4.2: режим мастера в apps/bot.
```

## 5. DoD 4.2 (кратко)

- статусы заказов, брак, `/stock`, фотоотчёт
- `pnpm ci:check`, ROADMAP 4.2 `[x]`, бриф 4.3
