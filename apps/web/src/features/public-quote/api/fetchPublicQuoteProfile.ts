import { defaultWorkspaceSettings, workspaceSettingsSchema } from "@prient-flow/shared";
import { supabase } from "@/shared/api";
import {
  DEMO_QUOTE_PROFILE,
  densityForMaterialType,
  type PublicQuoteProfile,
  type QuoteMaterialOption,
} from "../lib/demoCatalog";

type RpcMaterial = {
  id: string;
  name: string;
  type: string;
  cost_per_unit: number;
  color_hex: string | null;
};

type RpcProfile = {
  id: string;
  name: string;
  slug: string;
  settings: unknown;
  materials: RpcMaterial[] | null;
};

export async function fetchPublicQuoteProfile(
  slug: string | undefined,
): Promise<PublicQuoteProfile> {
  if (!slug || slug === "demo") {
    return DEMO_QUOTE_PROFILE;
  }

  const { data, error } = await supabase.rpc("get_public_quote_profile", {
    p_slug: slug,
  });

  if (error || !data) {
    throw new Error(
      error?.message?.includes("Could not find the function")
        ? "RPC get_public_quote_profile ещё не накатили. Выполни миграцию или открой /calc без slug."
        : "Цех с таким адресом не найден",
    );
  }

  const raw = data as RpcProfile;
  const settingsParsed = workspaceSettingsSchema.safeParse(raw.settings);
  const materials: QuoteMaterialOption[] = (raw.materials ?? [])
    .filter((m) => m.type === "filament" || m.type === "resin")
    .map((m) => ({
      id: m.id,
      name: m.name,
      type: m.type as "filament" | "resin",
      // cost_per_unit на складе = цена за единицу остатка; для filament считаем ₽/г
      costPerGram: Number(m.cost_per_unit) || 0,
      densityGPerCm3: densityForMaterialType(m.type),
      colorHex: m.color_hex,
    }));

  return {
    id: raw.id,
    name: raw.name,
    slug: raw.slug,
    settings: settingsParsed.success ? settingsParsed.data : defaultWorkspaceSettings,
    materials: materials.length > 0 ? materials : DEMO_QUOTE_PROFILE.materials,
  };
}
