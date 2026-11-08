import { useState } from "react";
import { analyzeMeshTriangles, type MeshAnalysis } from "@prient-flow/shared";
import {
  extractTrianglePositions,
  isSupportedModelFile,
  loadModelFile,
} from "@/features/model-drop";
import { captureCanvasThumbnail } from "../lib/captureCanvasThumbnail";
import { formatStorageUploadError, uploadModelAssets } from "../lib/uploadModelAssets";

const DEFAULT_DENSITY = 1.24;
const DEFAULT_INFILL = 20;

export type AttachedModelMeta = {
  fileName: string;
  analysis: MeshAnalysis;
  /** null — вес посчитан локально, файл в Storage не сохранился */
  stlFilePath: string | null;
  thumbnailPath: string | null;
  storageWarning?: string;
};

export interface OrderItemModelAttachProps {
  workspaceId: string;
  /** Опциональный canvas вьювера для thumbnail; без него upload только файла. */
  canvas?: HTMLCanvasElement | null;
  disabled?: boolean;
  onAttached: (meta: AttachedModelMeta) => void;
  onError?: (message: string) => void;
}

export function OrderItemModelAttach({
  workspaceId,
  canvas,
  disabled = false,
  onAttached,
  onError,
}: OrderItemModelAttachProps) {
  const [busy, setBusy] = useState(false);

  async function handleFile(file: File | undefined) {
    if (!file || disabled || busy) return;
    if (!isSupportedModelFile(file)) {
      onError?.("Нужен файл .stl или .obj");
      return;
    }

    setBusy(true);
    try {
      const model = await loadModelFile(file);
      const analysis = analyzeMeshTriangles(extractTrianglePositions(model), {
        densityGPerCm3: DEFAULT_DENSITY,
        infillPercent: DEFAULT_INFILL,
      });

      let stlFilePath: string | null = null;
      let thumbnailPath: string | null = null;
      let storageWarning: string | undefined;

      try {
        const thumbnail = await captureCanvasThumbnail(canvas);
        const uploaded = await uploadModelAssets({
          workspaceId,
          file,
          thumbnail,
        });
        stlFilePath = uploaded.stlFilePath;
        thumbnailPath = uploaded.thumbnailPath;
      } catch (uploadError) {
        const raw = uploadError instanceof Error ? uploadError.message : "Ошибка Storage";
        storageWarning = formatStorageUploadError(raw);
      }

      onAttached({
        fileName: file.name,
        analysis,
        stlFilePath,
        thumbnailPath,
        storageWarning,
      });
      // Вес уже подставлен — не дублируем ту же ошибку через onError.
    } catch (error) {
      onError?.(error instanceof Error ? error.message : "Не удалось прочитать модель");
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
      <span className="rounded-md border border-slate-300 bg-white px-2 py-1 hover:bg-slate-50">
        {busy ? "Считаю…" : "STL / OBJ"}
      </span>
      <input
        type="file"
        accept=".stl,.obj,model/stl,model/obj,application/sla"
        className="sr-only"
        disabled={disabled || busy}
        onChange={(event) => {
          void handleFile(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </label>
  );
}
