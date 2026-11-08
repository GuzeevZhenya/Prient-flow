# Память: Спринт 4.1 — каркас Telegram-бота

> Рабочий бриф. Составлено 2026-11-08 после закрытия Спринта 3.2 (геометрия + Storage).
> Источники: `ROADMAP.md` (4.1), `AGENTS.md`, `apps/bot`.

## Где мы

- Этапы 1–3 ✅ (вьювер + объём/вес/Storage).
- **Сейчас:** 4.1 — каркас `apps/bot` (grammY, Redis-сессии, `/start`, `/help`).
- Ветка: `feature/bot-skeleton` от актуального `main` (или от ветки 3.2 после merge).

## Что уже есть

| Путь                         | Состояние                                       |
| ---------------------------- | ----------------------------------------------- |
| `apps/bot`                   | манифест + заглушка                             |
| клиенты / `telegram_chat_id` | колонки и Zod есть                              |
| `public_tracking_token`      | у заказов есть; deep-link `track_<token>` — 4.1 |

## Задачи спринта (DoD)

1. grammY + `@grammyjs/conversations`, сессии в Upstash Redis.
2. Подключение к Supabase, роль по `telegram_chat_id`.
3. `/start` с deep-link `track_<public_tracking_token>` → привязка клиента.
4. `/help` + обработка неизвестных команд.
5. `pnpm ci:check` (+ тест пакета бота, если появится).
6. ROADMAP 4.1 → `[x]`; обновить AGENTS / PROJECT-MEMORY; бриф 4.2.

## Грабли

- Секреты бота только в `.env` (`BOT_TOKEN`, Redis, service role).
- Не смешивать клиентский и мастерский режимы до 4.2/4.3.
- Deep-link парсить строго; неизвестный token — понятный ответ, без утечки данных.

## Команды

```bash
pnpm --filter @prient-flow/bot dev
pnpm ci:check
```
