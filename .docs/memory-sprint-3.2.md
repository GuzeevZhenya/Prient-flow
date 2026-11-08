# Память: Спринт 3.2 — аналитика геометрии

> Рабочий бриф. Составлено 2026-11-08 после закрытия Спринта 3.1 (ModelViewer).
> Источники: `ROADMAP.md` (3.2), `AGENTS.md`, `widgets/model-viewer`,
> `features/model-drop`, колонка `order_items.stl_file_path`.

## Где мы

- Этапы 1–2 ✅, Спринт 3.1 ✅ (рендер STL/OBJ на `/calc`).
- **Сейчас:** 3.2 — объём, габариты, оценка веса; upload в Storage + thumbnail.
- Ветка: `feature/model-geometry` от актуального `feature/model-viewer` (или от `main` после merge).

## Что уже есть

| Путь                                           | Состояние                                             |
| ---------------------------------------------- | ----------------------------------------------------- |
| `widgets/model-viewer`                         | Canvas + orbit/grid/light + fit Bounds                |
| `features/model-drop`                          | DnD/выбор .stl/.obj, динамический STLLoader/OBJLoader |
| `/calc`                                        | превью + демо-куб `public/samples/demo-cube.stl`      |
| `order_items.stl_file_path` / `thumbnail_path` | колонки есть, upload — этот спринт                    |
| объём / вес                                    | не считать до этого спринта (было запрещено в 3.1)    |

## Задачи спринта (DoD)

1. Signed-volume меша → объём см³ (чистая функция, лучше в `packages/shared` + vitest).
2. Bounding box X×Y×Z из геометрии.
3. Оценка веса: объём × densuity × infill%; UI-поля или defaults из настроек.
4. Автозаполнение `estimated_weight_g` в позиции заказа (когда модель привязана).
5. Upload файла в Supabase Storage + canvas screenshot → `thumbnail_path`.
6. `pnpm ci:check` + `pnpm test` (если shared) + build web; браузер: drop → цифры веса/габаритов.
7. ROADMAP 3.2 → `[x]`; обновить AGENTS / PROJECT-MEMORY; бриф 4.1.

## Грабли

- Не ломать локальный preview 3.1 (File API без upload остаётся рабочим путём).
- Storage bucket + RLS: только свой `workspace_id` / owner.
- Thumbnail — после успешного fit камеры; не блокировать drop при ошибке скрина.
- FSD: геометрия/формулы — shared; upload — feature; viewer — widget.

## Команды

```bash
pnpm --filter @prient-flow/shared test
pnpm --filter @prient-flow/web build
pnpm ci:check
```
