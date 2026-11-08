import type { Conversation } from "@grammyjs/conversations";
import {
  DEFECT_RISK,
  MATERIAL_DENSITY_DEFAULTS,
  QUALITY_PRESETS,
  analyzeMeshTriangles,
  defaultWorkspaceSettings,
  parseStlToPositions,
  quoteFromGeometry,
  type QualityPresetId,
  type WorkspaceSettings,
} from "@prient-flow/shared";
import type { createServiceRoleClient } from "@prient-flow/database";
import type { BotContext } from "../session";

type ServiceClient = ReturnType<typeof createServiceRoleClient>;

async function downloadTelegramFile(
  ctx: BotContext,
  fileId: string,
  botToken: string,
): Promise<ArrayBuffer> {
  const file = await ctx.api.getFile(fileId);
  if (!file.file_path) {
    throw new Error("Telegram не вернул путь к файлу");
  }
  const url = `https://api.telegram.org/file/bot${botToken}/${file.file_path}`;
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error("Не удалось скачать файл из Telegram");
  }
  return response.arrayBuffer();
}

async function loadTariffs(
  supabase: ServiceClient,
  slug: string | null,
): Promise<WorkspaceSettings> {
  if (!slug) return defaultWorkspaceSettings;
  const { data } = await supabase
    .from("workspaces")
    .select("settings")
    .eq("slug", slug)
    .maybeSingle();
  if (!data?.settings) return defaultWorkspaceSettings;
  return { ...defaultWorkspaceSettings, ...(data.settings as WorkspaceSettings) };
}

function formatQuote(
  qualityId: QualityPresetId,
  quote: ReturnType<typeof quoteFromGeometry>,
  currency: string,
): string {
  const mins = Math.max(1, Math.round(quote.printTimeSec / 60));
  const q = QUALITY_PRESETS[qualityId];
  return [
    `Оценка (${q.label}, слой ${q.layerHeightMm} мм, PLA):`,
    `• вес ≈ ${quote.weightGrams} г`,
    `• время ≈ ${mins} мин`,
    `• себестоимость ${quote.cost} ${currency}`,
    `• цена клиенту ${quote.price} ${currency}`,
    "",
    "Это эвристика без слайсера. Точнее — после нарезки gcode.",
  ].join("\n");
}

export function createQuoteConversation(deps: {
  supabase: ServiceClient;
  workspaceSlug: string | null;
  botToken: string;
}) {
  return async function quoteConversation(
    conversation: Conversation<BotContext>,
    ctx: BotContext,
  ): Promise<void> {
    await ctx.reply("Пришли файл .stl (как документ). Для отмены — /cancel");

    const fileCtx = await conversation.wait();
    if (fileCtx.message?.text === "/cancel") {
      await fileCtx.reply("Котировка отменена.");
      return;
    }

    const doc = fileCtx.message?.document;
    const fileName = doc?.file_name ?? "";
    if (!doc || !fileName.toLowerCase().endsWith(".stl")) {
      await fileCtx.reply("Нужен документ .stl. Запусти /quote ещё раз.");
      return;
    }

    try {
      const buffer = await downloadTelegramFile(fileCtx, doc.file_id, deps.botToken);
      const positions = parseStlToPositions(buffer);
      const mesh = analyzeMeshTriangles(positions, {
        densityGPerCm3: MATERIAL_DENSITY_DEFAULTS.PLA,
        infillPercent: QUALITY_PRESETS.standard.infillPercent,
      });
      const tariffs = await loadTariffs(deps.supabase, deps.workspaceSlug);

      let qualityId: QualityPresetId = "standard";
      const build = (id: QualityPresetId) => {
        const preset = QUALITY_PRESETS[id];
        return quoteFromGeometry({
          volumeCm3: mesh.volumeCm3,
          bbox: mesh.bbox,
          densityGPerCm3: MATERIAL_DENSITY_DEFAULTS.PLA,
          infillPercent: preset.infillPercent,
          supportWastePercent: tariffs.supportWastePercent,
          costPerGram: 0.05,
          layerHeightMm: preset.layerHeightMm,
          speedFactor: preset.speedFactor,
          tariffs,
          defectRiskFactor: DEFECT_RISK.FDM_SIMPLE,
        });
      };

      await fileCtx.reply(formatQuote(qualityId, build(qualityId), tariffs.currency), {
        reply_markup: {
          inline_keyboard: [
            [
              { text: "Черновик", callback_data: "quote:draft" },
              { text: "Стандарт", callback_data: "quote:standard" },
              { text: "Качество", callback_data: "quote:fine" },
            ],
          ],
        },
      });

      const cb = await conversation.waitForCallbackQuery(/^quote:(draft|standard|fine)$/);
      const data = cb.callbackQuery.data;
      await cb.answerCallbackQuery();
      if (data === "quote:draft" || data === "quote:standard" || data === "quote:fine") {
        qualityId = data.replace("quote:", "") as QualityPresetId;
        await cb.reply(formatQuote(qualityId, build(qualityId), tariffs.currency));
      }
    } catch (error) {
      await fileCtx.reply(
        error instanceof Error ? `Не удалось посчитать: ${error.message}` : "Ошибка котировки",
      );
    }
  };
}
