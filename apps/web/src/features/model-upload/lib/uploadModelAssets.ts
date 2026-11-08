import { supabase } from "@/shared/api";
import { sanitizeFileName } from "./sanitizeFileName";

export const MODELS_BUCKET = "models";

export type UploadedModelAssets = {
  stlFilePath: string;
  thumbnailPath: string | null;
};

function guessModelContentType(fileName: string): string {
  const lower = fileName.toLowerCase();
  if (lower.endsWith(".stl")) return "model/stl";
  if (lower.endsWith(".obj")) return "text/plain";
  return "application/octet-stream";
}

/**
 * Загрузка модели (+ опциональный thumbnail) в бакет `models`.
 * Пути: `{workspaceId}/{assetId}/{file}` — RLS смотрит на первый сегмент.
 */
export async function uploadModelAssets(args: {
  workspaceId: string;
  file: File;
  thumbnail?: Blob | null;
}): Promise<UploadedModelAssets> {
  const assetId = crypto.randomUUID();
  const safeName = sanitizeFileName(args.file.name);
  const stlFilePath = `${args.workspaceId}/${assetId}/${safeName}`;

  const { error: modelError } = await supabase.storage
    .from(MODELS_BUCKET)
    .upload(stlFilePath, args.file, {
      contentType: guessModelContentType(safeName),
      upsert: false,
    });

  if (modelError) {
    throw new Error(modelError.message || "Не удалось загрузить модель в Storage");
  }

  let thumbnailPath: string | null = null;
  if (args.thumbnail && args.thumbnail.size > 0) {
    thumbnailPath = `${args.workspaceId}/${assetId}/thumb.png`;
    const { error: thumbError } = await supabase.storage
      .from(MODELS_BUCKET)
      .upload(thumbnailPath, args.thumbnail, {
        contentType: "image/png",
        upsert: false,
      });
    if (thumbError) {
      thumbnailPath = null;
    }
  }

  return { stlFilePath, thumbnailPath };
}
