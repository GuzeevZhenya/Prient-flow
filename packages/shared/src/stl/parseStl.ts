/**
 * Чистый парсер STL → плоский Float32Array позиций треугольников (xyz…).
 * Без three.js — для бота и серверных котировок.
 */

function isBinaryStl(buffer: ArrayBuffer): boolean {
  if (buffer.byteLength < 84) return false;
  const view = new DataView(buffer);
  const triangleCount = view.getUint32(80, true);
  return buffer.byteLength === 84 + triangleCount * 50;
}

function parseBinaryStl(buffer: ArrayBuffer): Float32Array {
  const view = new DataView(buffer);
  const triangleCount = view.getUint32(80, true);
  const out = new Float32Array(triangleCount * 9);
  let offset = 84;
  let o = 0;
  for (let t = 0; t < triangleCount; t += 1) {
    offset += 12; // normal
    for (let v = 0; v < 3; v += 1) {
      out[o++] = view.getFloat32(offset, true);
      out[o++] = view.getFloat32(offset + 4, true);
      out[o++] = view.getFloat32(offset + 8, true);
      offset += 12;
    }
    offset += 2; // attribute
  }
  return out;
}

function parseAsciiStl(text: string): Float32Array {
  const values: number[] = [];
  const re = /vertex\s+([-+eE0-9.]+)\s+([-+eE0-9.]+)\s+([-+eE0-9.]+)/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    values.push(Number(match[1]), Number(match[2]), Number(match[3]));
  }
  if (values.length < 9 || values.length % 9 !== 0) {
    throw new Error("Некорректный ASCII STL");
  }
  return Float32Array.from(values);
}

export function parseStlToPositions(buffer: ArrayBuffer): Float32Array {
  if (buffer.byteLength === 0) {
    throw new Error("Пустой STL");
  }
  if (isBinaryStl(buffer)) {
    return parseBinaryStl(buffer);
  }
  const text = new TextDecoder("utf-8").decode(buffer);
  if (!/solid/i.test(text) || !/vertex/i.test(text)) {
    throw new Error("Не удалось распознать STL (ни binary, ни ASCII)");
  }
  return parseAsciiStl(text);
}
