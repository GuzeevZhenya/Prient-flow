export type MeshBBoxMm = {
  xMm: number;
  yMm: number;
  zMm: number;
};

export type MeshAnalysisOptions = {
  /** Плотность материала, г/см³ (PLA ≈ 1.24). */
  densityGPerCm3: number;
  /** Заполнение 0–100%. */
  infillPercent: number;
};

export type MeshAnalysis = {
  volumeCm3: number;
  bbox: MeshBBoxMm;
  weightGrams: number;
};

function asPositions(positions: ArrayLike<number>): Float64Array {
  return positions instanceof Float64Array
    ? positions
    : Float64Array.from(positions as ArrayLike<number>);
}

/**
 * Signed-volume треугольников. Координаты в мм → результат в см³.
 * V = |Σ (1/6) a · (b × c)| / 1000
 */
export function signedVolumeCm3FromPositions(positions: ArrayLike<number>): number {
  const p = asPositions(positions);
  const triangleFloats = Math.floor(p.length / 9) * 9;
  let volumeMm3 = 0;

  for (let i = 0; i < triangleFloats; i += 9) {
    const ax = p[i]!;
    const ay = p[i + 1]!;
    const az = p[i + 2]!;
    const bx = p[i + 3]!;
    const by = p[i + 4]!;
    const bz = p[i + 5]!;
    const cx = p[i + 6]!;
    const cy = p[i + 7]!;
    const cz = p[i + 8]!;

    const crossX = by * cz - bz * cy;
    const crossY = bz * cx - bx * cz;
    const crossZ = bx * cy - by * cx;
    volumeMm3 += ax * crossX + ay * crossY + az * crossZ;
  }

  return Math.abs(volumeMm3) / 6 / 1000;
}

export function boundingBoxFromPositions(positions: ArrayLike<number>): MeshBBoxMm {
  const p = asPositions(positions);
  if (p.length < 3) {
    return { xMm: 0, yMm: 0, zMm: 0 };
  }

  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;

  for (let i = 0; i + 2 < p.length; i += 3) {
    const x = p[i]!;
    const y = p[i + 1]!;
    const z = p[i + 2]!;
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (z < minZ) minZ = z;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
    if (z > maxZ) maxZ = z;
  }

  return {
    xMm: maxX - minX,
    yMm: maxY - minY,
    zMm: maxZ - minZ,
  };
}

export function estimateWeightGrams(
  volumeCm3: number,
  densityGPerCm3: number,
  infillPercent: number,
): number {
  return volumeCm3 * densityGPerCm3 * (infillPercent / 100);
}

export function analyzeMeshTriangles(
  positions: ArrayLike<number>,
  options: MeshAnalysisOptions,
): MeshAnalysis {
  if (!(options.densityGPerCm3 >= 0) || !(options.infillPercent >= 0)) {
    throw new Error("Плотность и заполнение не могут быть отрицательными");
  }
  if (options.infillPercent > 100) {
    throw new Error("Заполнение не может быть больше 100%");
  }

  const volumeCm3 = signedVolumeCm3FromPositions(positions);
  return {
    volumeCm3,
    bbox: boundingBoxFromPositions(positions),
    weightGrams: estimateWeightGrams(volumeCm3, options.densityGPerCm3, options.infillPercent),
  };
}
