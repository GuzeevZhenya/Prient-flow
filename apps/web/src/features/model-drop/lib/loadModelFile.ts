import type { BufferGeometry, Group, Object3D } from "three";

export type LoadedModel =
  { format: "stl"; geometry: BufferGeometry } | { format: "obj"; object: Object3D };

function extensionOf(fileName: string): string {
  const dot = fileName.lastIndexOf(".");
  return dot >= 0 ? fileName.slice(dot + 1).toLowerCase() : "";
}

export function isSupportedModelFile(file: File): boolean {
  const ext = extensionOf(file.name);
  return ext === "stl" || ext === "obj";
}

/**
 * Парсит локальный .stl / .obj через three.js loaders (динамический import).
 * Без сети и без Supabase Storage — только File API.
 */
export async function loadModelFile(file: File): Promise<LoadedModel> {
  const ext = extensionOf(file.name);
  if (ext === "stl") {
    const { STLLoader } = await import("three/examples/jsm/loaders/STLLoader.js");
    const buffer = await file.arrayBuffer();
    const geometry = new STLLoader().parse(buffer);
    geometry.computeVertexNormals();
    return { format: "stl", geometry };
  }
  if (ext === "obj") {
    const { OBJLoader } = await import("three/examples/jsm/loaders/OBJLoader.js");
    const text = await file.text();
    const object = new OBJLoader().parse(text) as Group;
    return { format: "obj", object };
  }
  throw new Error("Поддерживаются только файлы .stl и .obj");
}
