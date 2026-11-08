import {
  MATERIAL_DENSITY_DEFAULTS,
  defaultWorkspaceSettings,
  type WorkspaceSettings,
} from "@prient-flow/shared";

export type QuoteMaterialOption = {
  id: string;
  name: string;
  type: "filament" | "resin";
  costPerGram: number;
  densityGPerCm3: number;
  colorHex: string | null;
};

export type PublicQuoteProfile = {
  id: string;
  name: string;
  slug: string;
  settings: WorkspaceSettings;
  materials: QuoteMaterialOption[];
};

export const DEMO_QUOTE_PROFILE: PublicQuoteProfile = {
  id: "demo",
  name: "Демо-цех Prient-flow",
  slug: "demo",
  settings: defaultWorkspaceSettings,
  materials: [
    {
      id: "demo-pla",
      name: "PLA (демо)",
      type: "filament",
      costPerGram: 0.05,
      densityGPerCm3: MATERIAL_DENSITY_DEFAULTS.PLA,
      colorHex: "#94a3b8",
    },
    {
      id: "demo-petg",
      name: "PETG (демо)",
      type: "filament",
      costPerGram: 0.07,
      densityGPerCm3: MATERIAL_DENSITY_DEFAULTS.PETG,
      colorHex: "#0ea5e9",
    },
    {
      id: "demo-resin",
      name: "Смола (демо)",
      type: "resin",
      costPerGram: 0.14,
      densityGPerCm3: MATERIAL_DENSITY_DEFAULTS.RESIN,
      colorHex: "#f59e0b",
    },
  ],
};

export function densityForMaterialType(type: string): number {
  if (type === "resin") return MATERIAL_DENSITY_DEFAULTS.RESIN;
  return MATERIAL_DENSITY_DEFAULTS.PLA;
}
