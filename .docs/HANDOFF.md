# HANDOFF — перенос на другой компьютер

Чеклист для **Спринта 4.2** (режим мастера в боте).

## 1. Ветка

```bash
git fetch origin
git checkout feature/public-quote
# или main после merge 3.3
```

## 2. Публичная котировка (уже есть)

- `/calc` — демо-тарифы
- `/calc/<workspace.slug>` — тарифы цеха (нужна миграция `public_quote_profile`)
- Настройки → скопировать публичную ссылку
- Бот: `/quote` + STL

## 3. Промпт агенту

```
Читай AGENTS.md и .docs/memory-sprint-4.2.md.
Делай Спринт 4.2: режим мастера в apps/bot.
```
