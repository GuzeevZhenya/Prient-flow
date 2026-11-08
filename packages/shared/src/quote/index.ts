import { calculateCost, calculatePrice } from "../pricing";
import type { WorkspaceSettings } from "../schemas";
import type { MeshBBoxMm } from "../geometry";

export const MATERIAL_DENSITY_DEFAULTS = {
  PLA: 1.24,
  PETG: 1.27,
  ABS: 1.04,
  RESIN: 1.1,
} as const;

export type MaterialDensityKey = keyof typeof MATERIAL_DENSITY_DEFAULTS;

export const QUALITY_PRESETS = {
  draft: {
    id: "draft" as const,
    label: "Черновик",
    layerHeightMm: 0.28,
    infillPercent: 15,
    speedFactor: 1.25,
  },
  standard: {
    id: "standard" as const,
    label: "Стандарт",
    layerHeightMm: 0.2,
    infillPercent: 20,
    speedFactor: 1,
  },
  fine: {
    id: "fine" as const,
    label: "Качество",
    layerHeightMm: 0.12,
    infillPercent: 20,
    speedFactor: 0.75,
  },
} as const;

export type QualityPresetId = keyof typeof QUALITY_PRESETS;

export type EstimatePrintTimeInput = {
  volumeCm3: number;
  bboxXMm: number;
  bboxYMm: number;
  bboxZMm: number;
  layerHeightMm: number;
  speedFactor: number;
};

/**
 * Эвристика времени печати (без слайсера).
 * Слои = высота / слой; площадь XY и объём задают поток материала.
 */
export function estimatePrintTimeSec(input: EstimatePrintTimeInput): number {
  if (!(input.layerHeightMm > 0) || !(input.speedFactor > 0)) {
    throw new Error("Высота слоя и speedFactor должны быть > 0");
  }
  if (input.volumeCm3 < 0 || input.bboxZMm < 0) {
    throw new Error("Объём и габариты не могут быть отрицательными");
  }

  const layerCount = Math.max(1, input.bboxZMm / input.layerHeightMm);
  const footprintMm2 = Math.max(1, input.bboxXMm * input.bboxYMm);
  // секунд на слой пропорционально площади; базовый «черновой» поток ~45 мм²/с при speedFactor=1
  const secPerLayer = footprintMm2 / (45 * input.speedFactor);
  const volumeBonusSec = (input.volumeCm3 * 1000) / (8 * input.speedFactor);

  return Math.round(layerCount * secPerLayer + volumeBonusSec);
}

export type QuoteTariffs = WorkspaceSettings;

export type QuoteFromGeometryInput = {
  volumeCm3: number;
  bbox: MeshBBoxMm;
  densityGPerCm3: number;
  infillPercent: number;
  supportWastePercent: number;
  costPerGram: number;
  layerHeightMm: number;
  speedFactor: number;
  tariffs: QuoteTariffs;
  defectRiskFactor: number;
  postProcessingMins?: number;
};

export type QuoteBreakdown = {
  material: number;
  electricity: number;
  depreciation: number;
  labor: number;
};

export type QuoteResult = {
  weightGrams: number;
  printTimeSec: number;
  cost: number;
  price: number;
  breakdown: QuoteBreakdown;
};

export function estimateWeightWithWaste(
  volumeCm3: number,
  densityGPerCm3: number,
  infillPercent: number,
  supportWastePercent: number,
): number {
  const solid = volumeCm3 * densityGPerCm3 * (infillPercent / 100);
  return solid * (1 + supportWastePercent / 100);
}

export function quoteFromGeometry(input: QuoteFromGeometryInput): QuoteResult {
  const weightGrams = estimateWeightWithWaste(
    input.volumeCm3,
    input.densityGPerCm3,
    input.infillPercent,
    input.supportWastePercent,
  );
  const printTimeSec = estimatePrintTimeSec({
    volumeCm3: input.volumeCm3,
    bboxXMm: input.bbox.xMm,
    bboxYMm: input.bbox.yMm,
    bboxZMm: input.bbox.zMm,
    layerHeightMm: input.layerHeightMm,
    speedFactor: input.speedFactor,
  });

  const postProcessingMins = input.postProcessingMins ?? input.tariffs.defaultPostProcessingMins;

  const pricingInput = {
    weightGrams,
    costPerGram: input.costPerGram,
    printTimeSec,
    powerWatts: input.tariffs.powerWatts,
    electricityRatePerKwh: input.tariffs.electricityRatePerKwh,
    depreciationPerHour: input.tariffs.depreciationPerHour,
    postProcessingMins,
    laborRatePerHour: input.tariffs.laborRatePerHour,
    defectRiskFactor: input.defectRiskFactor,
    marginPercent: input.tariffs.marginPercent,
  };

  const cost = calculateCost(pricingInput);
  const price = calculatePrice(pricingInput);

  const hours = printTimeSec / 3600;
  const material = weightGrams * input.costPerGram;
  const electricity =
    (input.tariffs.powerWatts / 1000) * hours * input.tariffs.electricityRatePerKwh;
  const depreciation = input.tariffs.depreciationPerHour * hours;
  const labor = input.tariffs.laborRatePerHour * (postProcessingMins / 60);

  return {
    weightGrams: Math.round(weightGrams * 100) / 100,
    printTimeSec,
    cost,
    price,
    breakdown: {
      material: Math.round(material * 100) / 100,
      electricity: Math.round(electricity * 100) / 100,
      depreciation: Math.round(depreciation * 100) / 100,
      labor: Math.round(labor * 100) / 100,
    },
  };
}
