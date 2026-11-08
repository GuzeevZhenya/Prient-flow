import { useState } from "react";
import { analyzeMeshTriangles, type MeshAnalysis } from "@prient-flow/shared";
import {
  extractTrianglePositions,
  isSupportedModelFile,
  loadModelFile,
} from "@/features/model-drop";
import { captureCanvasThumbnail } from "../lib/captureCanvasThumbnail";
import { uploadModelAssets } from "../lib/uploadModelAssets";

const DEFAULT_DENSITY = 1.24;
const DEFAULT_INFILL = 20;

export type AttachedModelMeta = {
  fileName: string;
  analysis: MeshAnalysis;
  stlFilePath: string;
  thumbnailPath: string | null;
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
      const thumbnail = await captureCanvasThumbnail(canvas);
      const uploaded = await uploadModelAssets({
        workspaceId,
        file,
        thumbnail,
      });
      onAttached({
        fileName: file.name,
        analysis,
        stlFilePath: uploaded.stlFilePath,
        thumbnailPath: uploaded.thumbnailPath,
      });
    } catch (error) {
      onError?.(error instanceof Error ? error.message : "Не удалось прикрепить модель");
    } finally {
      setBusy(false);
    }
  }

  return (
    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
      <span className="rounded-md border border-slate-300 bg-white px-2 py-1 hover:bg-slate-50">
        {busy ? "Загрузка…" : "STL / OBJ"}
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
