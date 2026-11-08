# PROJECT-MEMORY — память проекта Prient-flow

> Сжатый контекст для быстрого входа в проект (новый чат, новый агент, новый участник).
> Обновляется по мере развития. Последняя синхронизация: 2026-11-07
> (бриф следующего спринта: `.docs/memory-sprint-3.1.md`).

## Что это

ERP для 3D-печатной мастерской и студии покраса: заказы (канбан), склад
расходников (филамент/смола/краски/грунт), парк принтеров, расчёт
себестоимости и цены, Telegram-бот (пульт мастера + трекер клиента),
десктоп-хаб (перехват файлов слайсера, мост к принтерам в LAN).
Заложена мультитенантность (`workspaces`) — путь к SaaS.

Репозиторий: https://github.com/GuzeevZhenya/Prient-flow  
Рабочая ветка для агента: **`feature/cursor-agent-setup`** (Lesson-4 + Cursor).  
Перенос на другой ПК: `.docs/HANDOFF.md`.

## Ключевые архитектурные решения (приняты в чатах)

1. **Монорепо**: Turborepo + pnpm workspaces (`apps/*`, `packages/*`).
2. **Web — SPA, НЕ Next.js**: Vite + React 19 + TS, React Router 7,
   архитектура **Feature-Sliced Design** (app/pages/widgets/features/entities/shared,
   правила в `apps/web/ARCHITECTURE.md`, README в каждом слое).
   Референс FSD — проект стажировки Ict.
3. **Дата-слой web — RTK Query** (Redux Toolkit + react-redux).
   TanStack Query был на старте — выпилен, не возвращать.
4. **Бэкенд = Supabase** без отдельного API-сервиса: PostgreSQL, Auth,
   Storage, Realtime. Все приложения ходят через `packages/database`.
5. **Бизнес-логика только в `packages/shared`**: формулы цены, Zod-схемы,
   константы статусов. Apps — тонкие слои.
6. **Контур качества**: ESLint (flat) + Prettier + `tsc --noEmit` + vitest
   в корне; единая команда `pnpm ci:check`.

## Правила и регламенты (источники правды)

- `AGENTS.md` (бывшие CLAUDE.md → KIMI.md) — главный файл правил для Cursor.
- `.cursor/rules/` — `typescript-strict`, `data-and-state`, `definition-of-done`,
  `github-flow`, `frontend-fsd`, `package-boundaries`, `superpowers-allowlist`.
- `.cursor/skills/` — `/формат`, `/заключение`, плюс allowlist Superpowers:
  `systematic-debugging`, `verification-before-completion`,
  `receiving-code-review`, `dispatching-parallel-agents`, `tdd-packages`.
- `.cursor/agents/arch-reviewer.md` — read-only архитектурный ревьюер.
- `.cursor/docs/` — architecture / database / dev-guide.
- `REVIEW.md` — чеклист PR. `FILE-MAP.md` — карта файлов. `ROADMAP.md` — спринты.

## Окружение (Windows) — важные грабли

- **pnpm**: системный shim (`%LOCALAPPDATA%\pnpm`) не смог докачать 12.16.1 →
  во всех проектах закреплено `packageManager: "pnpm@10.32.1"` (в кэше shim'а).
  Рецидив: удалить `%LOCALAPPDATA%\pnpm\.tools\pnpm\<версия>*`.
- `ERR_PNPM_IGNORED_BUILDS` → `pnpm approve-builds electron esbuild -y`.
- Настройки pnpm — только в `pnpm-workspace.yaml` / `.npmrc`
  (поле `pnpm.*` в package.json игнорируется).
- Peer-варнинг `react-composer` (drei) vs React 19 — известный, безвредный.

## Рабочий процесс

- Разработка строго по `ROADMAP.md` (6 этапов → 22 спринта), последовательно.
- После каждого шага: `pnpm ci:check` → коммит (по просьбе) → пуш.
- Перед правками сверяться с git (`git log`, `git status`); уроки — ветки Lesson-N.

## Текущий статус (снимок 2026-11-07, Lesson-4 + Sprint 2.4)

✅ Сделано:

- Спринт 1.1 — каркас монорепо, зависимости, git.
- Контур качества + скиллы + субагент arch-reviewer + .cursor/rules.
- `apps/web` на Vite + React + FSD: роутер, layout, страницы-заглушки,
  Redux store с RTK Query.
- Спринт 1.2 — локальный Supabase (Docker): Studio `:54323`, API `:54321`.
- Спринт 1.3 — миграция `init_schema`: 8 таблиц, CHECK'и = enum'ы shared,
  индексы на все FK и `workspace_id`.
- Спринт 1.4 — RLS на всех таблицах: изоляция по `owner_id`, публичное
  чтение заказа по заголовку `X-Tracking-Token` (роль anon).
- Спринт 1.5 — `database.types.ts` сгенерирован, корневой `.env`,
  фабрика `createServiceRoleClient`, смоук-скрипт читает все 8 таблиц
  (`pnpm --filter @prient-flow/database smoke`).
- Спринт 2.1 — каркас SPA завершён: UI-кит в `shared/ui` (Button, Input,
  Label, Select, Modal на `<dialog>`, Card, Badge, Spinner), Supabase Auth
  (email/password) — `entities/session` (Redux-слайс) + `SessionProvider`,
  `features/auth` (LoginForm/LogoutButton), `pages/login`, защита роутов
  `app/routes/RequireAuth`; страница настроек workspace — тарифы в
  `workspaces.settings` (jsonb), схема `workspaceSettingsSchema` в shared,
  фича `features/workspace-settings`. Env для Vite — `apps/web/.env`
  (не коммитится, см. `.env.example`).
- Спринт 2.2 — математическое ядро в `packages/shared`: `pricingInputSchema`,
  `calculateCost` / `calculatePrice` (тарифы = имена settings), тесты
  FDM/SLA/края; статусы в `constants/` через re-export Zod `.options`.
- Спринт 2.3 — CRUD склада: Zod create/update/movement в shared,
  `entities/workspace` + `entities/material` (RTK Query, `workspace_id`),
  формы `features/material-form` и `features/material-adjust`,
  страница `/inventory` с фильтром по type и low-stock.
  Settings больше не ходят в Supabase напрямую.
- Спринт 2.4 — канбан заказов: `entities/client` + `entities/order`,
  формы, `widgets/kanban-board` (dnd-kit → `updateOrderStatus`),
  CRUD клиентов и позиций. На карточке дата — `created_at` (колонки срока нет).

- Спринт 3.1 — 3D-вьювер STL/OBJ на `/calc`: `widgets/model-viewer`
  (orbit/grid/light + Bounds fit), `features/model-drop` (File API,
  динамические STLLoader/OBJLoader), демо-куб в `public/samples/`.
- Спринт 3.2 — `packages/shared/geometry` (signed volume / bbox / вес),
  цифры на `/calc`, бакет `models` + `features/model-upload`, автозаполнение
  `estimated_weight_g` / путей STL в форме заказа.
- Спринт 4.1 — каркас `apps/bot`: grammY, conversations, Redis/memory session,
  `/start` deep-link, `/help`, роли по chat id + `MASTER_TELEGRAM_CHAT_IDS`.
- Спринт 3.3 — публичная котировка: shared quote + `/calc/:slug` + бот `/quote`.

⬜ Следующее по ROADMAP:

- Спринт 4.2 — режим мастера в боте.
  Рабочий бриф: `.docs/memory-sprint-4.2.md`.

## Открытые вопросы / техдолг

- Трекинг-токен: выбран заголовок `X-Tracking-Token`; если прокси будет
  резать заголовок — вернуться к RPC-обёртке.
- pgTAP-автотесты RLS не заведены (проверка 1.4 — ручной REST-сценарий).
- OAuth-провайдеры для Auth (Google/GitHub) — в бэклоге: локально не
  проверить без ключей провайдера; сейчас только email/password.
- `apps/desktop` и `apps/bot` — манифесты + заглушка бота (Этапы 4–5).

## История снимков

- 2026-11-05 — первичная память; синхронизация с Lesson-3
  (RTK Query, KIMI.md, .cursor/rules, arch-reviewer).
- 2026-11-06 — Lesson-4: спринты 1.3–1.5 (схема БД, RLS, типы и клиенты).
- 2026-11-06 — Lesson-4: спринт 2.1 (UI-кит, Supabase Auth + RequireAuth,
  настройки workspace).
- 2026-11-07 — миграция агентского контура Kimi → Cursor (`AGENTS.md`,
  `.cursor/skills|agents|docs`, REVIEW.md).
- 2026-11-07 — бриф Спринта 2.2 (pricing) в `.docs/memory-sprint-2.2.md`.
- 2026-11-07 — Спринт 2.3 (CRUD склада); бриф 2.4 в `.docs/memory-sprint-2.4.md`.
- 2026-11-07 — Спринт 2.4 (канбан + клиенты); бриф 3.1 в `.docs/memory-sprint-3.1.md`.
- 2026-11-08 — Спринт 3.1 (ModelViewer + drop); бриф 3.2 в `.docs/memory-sprint-3.2.md`.
- 2026-11-08 — Спринт 3.2 (геометрия + Storage); бриф 4.1 в `.docs/memory-sprint-4.1.md`.
- 2026-11-08 — Спринт 4.1 (каркас бота); бриф 4.2 в `.docs/memory-sprint-4.2.md`.
- 2026-11-08 — Спринт 3.3 (публичная котировка); `.docs/memory-sprint-quote.md`.
