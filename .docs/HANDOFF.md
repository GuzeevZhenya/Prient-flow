# HANDOFF — перенос на другой компьютер

Чеклист, чтобы открыть Cursor в этом репо и сразу идти в **Спринт 4.1**.

## 1. Клон и ветка

```bash
git clone https://github.com/GuzeevZhenya/Prient-flow.git
cd Prient-flow
git fetch origin
git checkout feature/model-geometry
```

На этой ветке: спринты 1.x–3.2 + Cursor-контур. Не начинай спринт с голого
`main` — там только каркас. Актуальное состояние — `AGENTS.md`.

Альтернатива пути клона (как удобно): `F:\cursor-projects\print-flow` или
любой другой каталог. Путь в доках не важен — важен корень репо в Cursor.

## 2. Софт на машине

| Нужно сейчас (4.1)                                       | Зачем                                 |
| -------------------------------------------------------- | ------------------------------------- |
| Node.js ≥ 20                                             | runtime                               |
| pnpm (подтянется через `packageManager`: `pnpm@10.32.1`) | install / test                        |
| Cursor                                                   | агент читает `AGENTS.md` и `.cursor/` |
| Аккаунт Telegram BotFather + Upstash Redis               | токен бота и сессии                   |

| Можно позже                      | Зачем     |
| -------------------------------- | --------- |
| Docker Desktop + Supabase CLI    | локальная БД / Storage |
| Аккаунт GitHub + `gh auth login` | PR из CLI |

## 3. Установка

```bash
pnpm install
pnpm --filter @prient-flow/shared test
```

Env для web/БД/бота — см. `.env.example`. Vite читает `apps/web/.env`.

## 4. Открыть в Cursor

1. File → Open Folder → корень клона (`Prient-flow`).
2. Новый чат Agent.
3. Первое сообщение (можно копировать):

```
Читай AGENTS.md и .docs/memory-sprint-4.1.md.
Делай Спринт 4.1 по брифу: каркас apps/bot, /start и /help.
```

Агент подхватит rules из `.cursor/rules/` (в т.ч. allowlist Superpowers),
скиллы `/формат` и `/заключение`, субагента `arch-reviewer`.

## 5. Что читать (порядок)

1. `.docs/HANDOFF.md` — этот файл
2. `.docs/memory-sprint-4.1.md` — бриф спринта
3. `AGENTS.md` — инварианты
4. `ROADMAP.md` — чекбоксы 4.1
5. При необходимости: `.docs/PROJECT-MEMORY.md`, `.cursor/docs/dev-guide.md`

## 6. Definition of Done спринта (кратко)

- grammY + Redis-сессии, роль по `telegram_chat_id`
- `/start` deep-link + `/help`
- `pnpm ci:check`, ROADMAP 4.1 `[x]`, бриф 4.2

## 7. Если pnpm сломался (Windows)

```powershell
Remove-Item -Recurse -Force "$env:LOCALAPPDATA\pnpm\.tools\pnpm\10.32.1*" -ErrorAction SilentlyContinue
pnpm --version
pnpm approve-builds electron esbuild -y   # если ERR_PNPM_IGNORED_BUILDS
```
