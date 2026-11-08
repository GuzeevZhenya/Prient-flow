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

export function formatStorageUploadError(message: string): string {
  const lower = message.toLowerCase();
  if (lower.includes("bucket not found") || lower.includes("not found")) {
    return (
      "В Supabase нет бакета «models». Выполни в SQL Editor миграцию " +
      "supabase/migrations/20261108095308_models_storage.sql (или Storage → New bucket → models)."
    );
  }
  return message || "Не удалось загрузить модель в Storage";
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
      contentType: args.file.type || guessModelContentType(safeName),
      upsert: false,
    });

  if (modelError) {
    throw new Error(formatStorageUploadError(modelError.message));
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
