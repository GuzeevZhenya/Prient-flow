import { describe, expect, it } from "vitest";

import {
  analyzeMeshTriangles,
  boundingBoxFromPositions,
  estimateWeightGrams,
  signedVolumeCm3FromPositions,
} from "./index";

/** Ось-выровненный куб 10×10×10 мм → 1 см³. */
function unitCube10mmPositions(): Float32Array {
  const faces: Array<[number, number, number, number, number, number, number, number, number]> = [
    // -Z
    [0, 0, 0, 10, 0, 0, 10, 10, 0],
    [0, 0, 0, 10, 10, 0, 0, 10, 0],
    // +Z
    [0, 0, 10, 10, 10, 10, 10, 0, 10],
    [0, 0, 10, 0, 10, 10, 10, 10, 10],
    // -Y
    [0, 0, 0, 10, 0, 10, 10, 0, 0],
    [0, 0, 0, 0, 0, 10, 10, 0, 10],
    // +Y
    [0, 10, 0, 10, 10, 0, 10, 10, 10],
    [0, 10, 0, 10, 10, 10, 0, 10, 10],
    // -X
    [0, 0, 0, 0, 10, 0, 0, 10, 10],
    [0, 0, 0, 0, 10, 10, 0, 0, 10],
    // +X
    [10, 0, 0, 10, 10, 10, 10, 10, 0],
    [10, 0, 0, 10, 0, 10, 10, 10, 10],
  ];
  return new Float32Array(faces.flat());
}

describe("signedVolumeCm3FromPositions", () => {
  it("считает объём куба 10×10×10 мм как 1 см³", () => {
    expect(signedVolumeCm3FromPositions(unitCube10mmPositions())).toBeCloseTo(1, 5);
  });

  it("возвращает 0 для пустого массива и неполного треугольника", () => {
    expect(signedVolumeCm3FromPositions([])).toBe(0);
    expect(signedVolumeCm3FromPositions([0, 0, 0, 1, 0, 0])).toBe(0);
  });
});

describe("boundingBoxFromPositions", () => {
  it("возвращает габариты X×Y×Z в мм", () => {
    expect(boundingBoxFromPositions(unitCube10mmPositions())).toEqual({
      xMm: 10,
      yMm: 10,
      zMm: 10,
    });
  });

  it("возвращает нули для пустых позиций", () => {
    expect(boundingBoxFromPositions([])).toEqual({ xMm: 0, yMm: 0, zMm: 0 });
  });
});

describe("estimateWeightGrams", () => {
  it("вес = объём × плотность × доля заполнения", () => {
    // 1 см³ PLA 1.24 при 20% ≈ 0.248 г
    expect(estimateWeightGrams(1, 1.24, 20)).toBeCloseTo(0.248, 5);
    expect(estimateWeightGrams(1, 1.24, 100)).toBeCloseTo(1.24, 5);
  });

  it("отклоняет отрицательные входы через analyzeMeshTriangles", () => {
    expect(() =>
      analyzeMeshTriangles(unitCube10mmPositions(), {
        densityGPerCm3: -1,
        infillPercent: 20,
      }),
    ).toThrow();
  });
});

describe("analyzeMeshTriangles", () => {
  it("собирает объём, bbox и вес для куба", () => {
    const result = analyzeMeshTriangles(unitCube10mmPositions(), {
      densityGPerCm3: 1.24,
      infillPercent: 20,
    });
    expect(result.volumeCm3).toBeCloseTo(1, 5);
    expect(result.bbox).toEqual({ xMm: 10, yMm: 10, zMm: 10 });
    expect(result.weightGrams).toBeCloseTo(0.248, 5);
  });
});
