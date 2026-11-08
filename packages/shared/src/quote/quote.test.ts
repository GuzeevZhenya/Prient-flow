import { describe, expect, it } from "vitest";
import { DEFECT_RISK } from "../constants";
import { defaultWorkspaceSettings } from "../schemas";
import {
  MATERIAL_DENSITY_DEFAULTS,
  QUALITY_PRESETS,
  estimatePrintTimeSec,
  quoteFromGeometry,
} from "./index";

describe("QUALITY_PRESETS", () => {
  it("содержит draft / standard / fine с положительным слоем", () => {
    expect(QUALITY_PRESETS.draft.layerHeightMm).toBeGreaterThan(QUALITY_PRESETS.fine.layerHeightMm);
    expect(QUALITY_PRESETS.standard.infillPercent).toBeGreaterThan(0);
  });
});

describe("estimatePrintTimeSec", () => {
  it("для куба 20 мм даёт разумное время (>0) и растёт при меньшем слое", () => {
    const cube = { volumeCm3: 8, bboxZMm: 20, bboxXMm: 20, bboxYMm: 20 };
    const draft = estimatePrintTimeSec({
      ...cube,
      layerHeightMm: QUALITY_PRESETS.draft.layerHeightMm,
      speedFactor: QUALITY_PRESETS.draft.speedFactor,
    });
    const fine = estimatePrintTimeSec({
      ...cube,
      layerHeightMm: QUALITY_PRESETS.fine.layerHeightMm,
      speedFactor: QUALITY_PRESETS.fine.speedFactor,
    });
    expect(draft).toBeGreaterThan(60);
    expect(fine).toBeGreaterThan(draft);
  });

  it("отклоняет нулевой или отрицательный слой", () => {
    expect(() =>
      estimatePrintTimeSec({
        volumeCm3: 1,
        bboxZMm: 10,
        bboxXMm: 10,
        bboxYMm: 10,
        layerHeightMm: 0,
        speedFactor: 1,
      }),
    ).toThrow();
  });
});

describe("quoteFromGeometry", () => {
  it("считает вес, время, cost и price с наценкой для PLA куба", () => {
    const result = quoteFromGeometry({
      volumeCm3: 8,
      bbox: { xMm: 20, yMm: 20, zMm: 20 },
      densityGPerCm3: MATERIAL_DENSITY_DEFAULTS.PLA,
      infillPercent: 20,
      supportWastePercent: 15,
      costPerGram: 0.05,
      layerHeightMm: 0.2,
      speedFactor: 1,
      tariffs: {
        ...defaultWorkspaceSettings,
        powerWatts: 350,
        depreciationPerHour: 1.5,
        defaultPostProcessingMins: 15,
        supportWastePercent: 15,
      },
      defectRiskFactor: DEFECT_RISK.FDM_SIMPLE,
    });

    // 8 cm³ × 1.24 × 0.2 × 1.15 ≈ 2.27 г
    expect(result.weightGrams).toBeGreaterThan(2);
    expect(result.weightGrams).toBeLessThan(3);
    expect(result.printTimeSec).toBeGreaterThan(0);
    expect(result.cost).toBeGreaterThan(0);
    expect(result.price).toBeGreaterThan(result.cost);
    expect(result.breakdown.material).toBeGreaterThan(0);
  });
});
