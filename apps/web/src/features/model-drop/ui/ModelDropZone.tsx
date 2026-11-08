import { useCallback, useState, type DragEvent, type ReactNode } from "react";
import { isSupportedModelFile, loadModelFile, type LoadedModel } from "../lib/loadModelFile";

export interface ModelDropZoneProps {
  children: ReactNode;
  onLoaded: (model: LoadedModel, fileName: string, file: File) => void;
  onError?: (message: string) => void;
  className?: string;
}

export function ModelDropZone({ children, onLoaded, onError, className = "" }: ModelDropZoneProps) {
  const [active, setActive] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleFiles = useCallback(
    async (files: FileList | null) => {
      const file = files?.[0];
      if (!file) return;
      if (!isSupportedModelFile(file)) {
        onError?.("Перетащите файл .stl или .obj");
        return;
      }
      setBusy(true);
      try {
        const model = await loadModelFile(file);
        onLoaded(model, file.name, file);
      } catch (error) {
        const message = error instanceof Error ? error.message : "Не удалось прочитать модель";
        onError?.(message);
      } finally {
        setBusy(false);
        setActive(false);
      }
    },
    [onError, onLoaded],
  );

  function onDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    if (!active) setActive(true);
  }

  function onDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    setActive(false);
  }

  function onDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    event.stopPropagation();
    void handleFiles(event.dataTransfer.files);
  }

  return (
    <div
      role="region"
      aria-label="Зона загрузки 3D-модели"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
      className={`relative rounded-xl border-2 border-dashed transition-colors ${
        active ? "border-slate-900 bg-slate-100" : "border-slate-300 bg-white"
      } ${className}`}
    >
      {children}
      <div className="pointer-events-none absolute inset-x-0 bottom-0 z-10 flex items-center justify-between gap-3 bg-gradient-to-t from-white/95 to-transparent px-4 pb-3 pt-8 text-sm text-slate-600">
        <span>
          {busy
            ? "Читаю модель…"
            : active
              ? "Отпустите файл"
              : "ЛКМ — крутить · колёсико — зум · ПКМ — сдвиг · сюда же можно бросить .stl/.obj"}
        </span>
        <label className="pointer-events-auto cursor-pointer rounded-md bg-slate-900 px-3 py-1.5 text-xs font-medium text-white hover:bg-slate-700">
          Выбрать файл
          <input
            type="file"
            accept=".stl,.obj,model/stl,model/obj,application/sla"
            className="sr-only"
            disabled={busy}
            onChange={(event) => {
              void handleFiles(event.target.files);
              event.target.value = "";
            }}
          />
        </label>
      </div>
    </div>
  );
}
