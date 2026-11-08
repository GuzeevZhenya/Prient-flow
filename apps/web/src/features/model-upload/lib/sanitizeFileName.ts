/** Имя файла для Storage: только безопасные символы, без path traversal. */
export function sanitizeFileName(name: string): string {
  const base = name.split(/[/\\]/).pop() ?? "model.bin";
  const cleaned = base.replace(/[^\w.\-()+ ]+/g, "_").trim();
  return cleaned.length > 0 ? cleaned.slice(0, 120) : "model.bin";
}
