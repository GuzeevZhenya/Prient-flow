/**
 * Снимок WebGL-canvas → PNG Blob. Нужен preserveDrawingBuffer на Canvas.
 * Ошибка скрина не должна ломать загрузку модели — возвращает null.
 */
export async function captureCanvasThumbnail(
  canvas: HTMLCanvasElement | null | undefined,
): Promise<Blob | null> {
  if (!canvas) return null;

  return new Promise((resolve) => {
    try {
      canvas.toBlob(
        (blob) => {
          resolve(blob && blob.size > 0 ? blob : null);
        },
        "image/png",
        0.92,
      );
    } catch {
      resolve(null);
    }
  });
}
