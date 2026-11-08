import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query";
import { useSelector } from "react-redux";
import {
  DEFECT_RISK,
  QUALITY_PRESETS,
  analyzeMeshTriangles,
  quoteFromGeometry,
  type QualityPresetId,
} from "@prient-flow/shared";
import { selectSessionStatus, selectSessionUser } from "@/entities/session";
import { useGetWorkspaceByOwnerQuery } from "@/entities/workspace";
import {
  ModelDropZone,
  extractTrianglePositions,
  loadModelFile,
  type LoadedModel,
} from "@/features/model-drop";
import {
  DEMO_QUOTE_PROFILE,
  fetchPublicQuoteProfile,
  type PublicQuoteProfile,
  type QuoteMaterialOption,
} from "@/features/public-quote";
import { ModelViewer } from "@/widgets/model-viewer";
import { ROUTES } from "@/shared/config/routes";
import { formatMoney } from "@/shared/lib";
import { Button, Input, Label, Select, Spinner } from "@/shared/ui";

export function CalculatorPage() {
  const { slug } = useParams<{ slug?: string }>();
  const sessionStatus = useSelector(selectSessionStatus);
  const user = useSelector(selectSessionUser);
  const homeTo = sessionStatus === "authenticated" ? ROUTES.dashboard : ROUTES.login;
  const homeLabel = sessionStatus === "authenticated" ? "На главную" : "Вход в цех";
  const { data: ownerWorkspace } = useGetWorkspaceByOwnerQuery(user?.id ?? skipToken);

  const [profile, setProfile] = useState<PublicQuoteProfile>(DEMO_QUOTE_PROFILE);
  const [profileLoading, setProfileLoading] = useState(Boolean(slug));
  const [profileError, setProfileError] = useState<string | null>(null);

  const [model, setModel] = useState<LoadedModel | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [qualityId, setQualityId] = useState<QualityPresetId>("standard");
  const [materialId, setMaterialId] = useState<string>(DEMO_QUOTE_PROFILE.materials[0]!.id);
  const [infillPercent, setInfillPercent] = useState<number>(
    QUALITY_PRESETS.standard.infillPercent,
  );
  const [postMins, setPostMins] = useState(DEMO_QUOTE_PROFILE.settings.defaultPostProcessingMins);

  useEffect(() => {
    let cancelled = false;
    setProfileLoading(true);
    setProfileError(null);
    void fetchPublicQuoteProfile(slug)
      .then((loaded) => {
        if (cancelled) return;
        setProfile(loaded);
        const first = loaded.materials[0];
        if (first) setMaterialId(first.id);
        setPostMins(loaded.settings.defaultPostProcessingMins);
      })
      .catch((loadError: unknown) => {
        if (cancelled) return;
        setProfileError(loadError instanceof Error ? loadError.message : "Ошибка профиля");
        setProfile(DEMO_QUOTE_PROFILE);
      })
      .finally(() => {
        if (!cancelled) setProfileLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  const tariffs = useMemo(() => {
    if (sessionStatus === "authenticated" && ownerWorkspace && !slug) {
      return ownerWorkspace.settings;
    }
    return profile.settings;
  }, [ownerWorkspace, profile.settings, sessionStatus, slug]);

  const material: QuoteMaterialOption =
    profile.materials.find((item) => item.id === materialId) ??
    profile.materials[0] ??
    DEMO_QUOTE_PROFILE.materials[0]!;

  const quality = QUALITY_PRESETS[qualityId];

  const analysis = useMemo(() => {
    if (!model) return null;
    try {
      return analyzeMeshTriangles(extractTrianglePositions(model), {
        densityGPerCm3: material.densityGPerCm3,
        infillPercent,
      });
    } catch {
      return null;
    }
  }, [infillPercent, material.densityGPerCm3, model]);

  const quote = useMemo(() => {
    if (!analysis) return null;
    return quoteFromGeometry({
      volumeCm3: analysis.volumeCm3,
      bbox: analysis.bbox,
      densityGPerCm3: material.densityGPerCm3,
      infillPercent,
      supportWastePercent: tariffs.supportWastePercent,
      costPerGram: material.costPerGram,
      layerHeightMm: quality.layerHeightMm,
      speedFactor: quality.speedFactor,
      tariffs,
      defectRiskFactor:
        material.type === "resin" ? DEFECT_RISK.SLA_COMPLEX : DEFECT_RISK.FDM_SIMPLE,
      postProcessingMins: postMins,
    });
  }, [analysis, infillPercent, material, postMins, quality, tariffs]);

  function applyModel(loaded: LoadedModel, name: string) {
    setModel(loaded);
    setFileName(name);
    setError(null);
  }

  async function loadSampleCube() {
    setSampleLoading(true);
    setError(null);
    try {
      const response = await fetch("/samples/demo-cube.stl");
      if (!response.ok) throw new Error("Не удалось скачать демо-куб");
      const blob = await response.blob();
      const file = new File([blob], "demo-cube.stl", { type: "model/stl" });
      applyModel(await loadModelFile(file), file.name);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Ошибка демо-модели");
    } finally {
      setSampleLoading(false);
    }
  }

  const onQualityChange = useCallback((id: QualityPresetId) => {
    setQualityId(id);
    setInfillPercent(QUALITY_PRESETS[id].infillPercent);
  }, []);

  if (profileLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Spinner size="lg" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-6 py-3 sm:px-10">
          <Link to={homeTo} className="text-sm font-semibold text-slate-900">
            Prient-flow
          </Link>
          <Link
            to={homeTo}
            className="rounded-md bg-slate-900 px-3 py-1.5 text-sm font-medium text-white hover:bg-slate-700"
          >
            {homeLabel}
          </Link>
        </div>
      </header>
      <section className="mx-auto max-w-5xl space-y-8 p-6 sm:p-10">
        <div>
          <p className="text-xs font-medium uppercase tracking-[0.2em] text-amber-700">
            Публичная котировка
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">{profile.name}</h1>
          <p className="mt-3 max-w-2xl text-slate-600">
            Загрузи STL/OBJ, выбери материал и качество — получишь оценку веса, времени и цены с
            наценкой цеха. Без слайсера (эвристика); после слайса цифры уточнятся.
          </p>
          {profileError ? <p className="mt-2 text-sm text-amber-800">{profileError}</p> : null}
        </div>

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-800">
              3D-превью{fileName ? ` · ${fileName}` : ""}
            </p>
            <Button
              variant="secondary"
              size="sm"
              loading={sampleLoading}
              onClick={() => void loadSampleCube()}
            >
              Демо-куб
            </Button>
          </div>
          <ModelDropZone
            className="h-[420px]"
            onLoaded={(loaded, name) => applyModel(loaded, name)}
            onError={setError}
          >
            <ModelViewer model={model} className="h-full pb-12" />
          </ModelDropZone>
          {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
        </div>

        <div className="grid gap-4 rounded-xl border border-slate-200 bg-white p-4 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Label htmlFor="quote-material">Материал</Label>
            <Select
              id="quote-material"
              value={material.id}
              onChange={(event) => setMaterialId(event.target.value)}
            >
              {profile.materials.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name} · {formatMoney(item.costPerGram)} /г
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="quote-quality">Качество</Label>
            <Select
              id="quote-quality"
              value={qualityId}
              onChange={(event) => onQualityChange(event.target.value as QualityPresetId)}
            >
              {(Object.keys(QUALITY_PRESETS) as QualityPresetId[]).map((id) => (
                <option key={id} value={id}>
                  {QUALITY_PRESETS[id].label} · {QUALITY_PRESETS[id].layerHeightMm} мм
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label htmlFor="quote-infill">Infill, %</Label>
            <Input
              id="quote-infill"
              type="number"
              min={0}
              max={100}
              value={infillPercent}
              onChange={(event) => setInfillPercent(Number(event.target.value))}
            />
          </div>
          <div>
            <Label htmlFor="quote-post">Постобработка, мин</Label>
            <Input
              id="quote-post"
              type="number"
              min={0}
              value={postMins}
              onChange={(event) => setPostMins(Number(event.target.value))}
            />
          </div>
        </div>

        {quote && analysis ? (
          <div className="space-y-4">
            <dl className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <dt className="text-xs uppercase tracking-wide text-slate-500">Объём / габариты</dt>
                <dd className="mt-1 text-sm font-semibold text-slate-900">
                  {formatMoney(analysis.volumeCm3)} см³ · {formatMoney(analysis.bbox.xMm)}×
                  {formatMoney(analysis.bbox.yMm)}×{formatMoney(analysis.bbox.zMm)} мм
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <dt className="text-xs uppercase tracking-wide text-slate-500">Вес (оценка)</dt>
                <dd className="mt-1 text-lg font-semibold text-slate-900">
                  {formatMoney(quote.weightGrams)} г
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <dt className="text-xs uppercase tracking-wide text-slate-500">
                  Время (эвристика)
                </dt>
                <dd className="mt-1 text-lg font-semibold text-slate-900">
                  {Math.max(1, Math.round(quote.printTimeSec / 60))} мин
                </dd>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50 px-4 py-3">
                <dt className="text-xs uppercase tracking-wide text-amber-800">Цена клиенту</dt>
                <dd className="mt-1 text-2xl font-bold text-slate-900">
                  {formatMoney(quote.price)} {tariffs.currency}
                </dd>
                <p className="mt-1 text-xs text-slate-600">
                  себестоимость {formatMoney(quote.cost)} · наценка {tariffs.marginPercent}%
                </p>
              </div>
            </dl>
            <dl className="grid gap-2 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600 sm:grid-cols-4">
              <div className="flex justify-between gap-2 sm:block">
                <dt>Материал</dt>
                <dd className="font-medium text-slate-900">
                  {formatMoney(quote.breakdown.material)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt>Станок</dt>
                <dd className="font-medium text-slate-900">
                  {formatMoney(quote.breakdown.depreciation)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt>Электричество</dt>
                <dd className="font-medium text-slate-900">
                  {formatMoney(quote.breakdown.electricity)}
                </dd>
              </div>
              <div className="flex justify-between gap-2 sm:block">
                <dt>Труд</dt>
                <dd className="font-medium text-slate-900">{formatMoney(quote.breakdown.labor)}</dd>
              </div>
            </dl>
            <div className="flex flex-wrap gap-2">
              {sessionStatus === "authenticated" ? (
                <Link
                  to={ROUTES.orders}
                  className="inline-flex rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  Оформить заказ →
                </Link>
              ) : (
                <Link
                  to={ROUTES.login}
                  className="inline-flex rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-700"
                >
                  Войти и оформить заказ →
                </Link>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-slate-500">Загрузи модель — появится расчёт цены.</p>
        )}
      </section>
    </div>
  );
}
