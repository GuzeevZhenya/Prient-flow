# Слой `widgets` — крупные самостоятельные блоки

Собирают entities и features в законченные блоки интерфейса:
канбан-доска, таблица склада, карточка принтера с телеметрией, сайдбар, шапка.

Структура слайса: `widgets/<name>/ui/<Name>.tsx` + `index.ts` (public API).

Текущие: `sidebar/`, `header/`, `kanban-board/`, `workshop-overview/`,
`model-viewer/` (3.1).
Планируются: `printer-status-card/` (Этап 6).

**Импортирует:** features, entities, shared.
