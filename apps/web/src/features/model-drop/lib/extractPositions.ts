import type { BufferGeometry, Mesh, Object3D } from "three";
import type { LoadedModel } from "./loadModelFile";

/**
 * Собирает позиции треугольников (xyz…) из загруженной модели для analyzeMeshTriangles.
 * Координаты считаем миллиметрами (как в типичном STL из CAD).
 */
export function extractTrianglePositions(model: LoadedModel): Float32Array {
  const out: number[] = [];

  if (model.format === "stl") {
    appendGeometryTriangles(model.geometry, out);
  } else {
    model.object.traverse((node: Object3D) => {
      const mesh = node as Mesh;
      if (mesh.isMesh && mesh.geometry) {
        appendGeometryTriangles(mesh.geometry, out);
      }
    });
  }

  return Float32Array.from(out);
}

function appendGeometryTriangles(geometry: BufferGeometry, out: number[]): void {
  const position = geometry.getAttribute("position");
  if (!position) return;

  if (geometry.index) {
    const index = geometry.index;
    for (let i = 0; i < index.count; i += 1) {
      const vertexIndex = index.getX(i);
      out.push(position.getX(vertexIndex), position.getY(vertexIndex), position.getZ(vertexIndex));
    }
    return;
  }

  for (let i = 0; i < position.count; i += 1) {
    out.push(position.getX(i), position.getY(i), position.getZ(i));
  }
}
