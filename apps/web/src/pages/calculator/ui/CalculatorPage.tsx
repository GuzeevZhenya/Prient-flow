import { useCallback, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import { skipToken } from "@reduxjs/toolkit/query";
import { useSelector } from "react-redux";
import {
  analyzeMeshTriangles,
  calculateCost,
  calculatePrice,
  DEFECT_RISK,
  type MeshAnalysis,
  type PricingInput,
} from "@prient-flow/shared";
import { selectSessionStatus, selectSessionUser } from "@/entities/session";
import { useGetWorkspaceByOwnerQuery } from "@/entities/workspace";
import {
  ModelDropZone,
  extractTrianglePositions,
  loadModelFile,
  type LoadedModel,
} from "@/features/model-drop";
import { captureCanvasThumbnail, uploadModelAssets } from "@/features/model-upload";
import { ModelViewer } from "@/widgets/model-viewer";
import { ROUTES } from "@/shared/config/routes";
import { formatMoney } from "@/shared/lib";
import { Button } from "@/shared/ui";

const DEFAULT_DENSITY = 1.24;
const DEFAULT_INFILL = 20;

interface SampleJob {
  title: string;
  story: string;
  input: PricingInput;
}

const SAMPLES: SampleJob[] = [
  {
    title: "Миниатюра, SLA",
    story: "32 мм, смола, промывка и грунт. Типичный заказ студии покраса.",
    input: {
      weightGrams: 22,
      costPerGram: 0.14,
      printTimeSec: 18_000,
      powerWatts: 120,
      electricityRatePerKwh: 0.25,
      depreciationPerHour: 0.6,
      postProcessingMins: 40,
      laborRatePerHour: 18,
      defectRiskFactor: DEFECT_RISK.SLA_COMPLEX,
      marginPercent: 40,
    },
  },
  {
    title: "Корпус датчика, FDM",
    story: "PETG, 4 часа печати, лёгкая постобработка. Прототип для инженера.",
    input: {
      weightGrams: 62,
      costPerGram: 0.05,
      printTimeSec: 14_400,
      powerWatts: 350,
      electricityRatePerKwh: 0.25,
      depreciationPerHour: 1.5,
      postProcessingMins: 25,
      laborRatePerHour: 18,
      defectRiskFactor: DEFECT_RISK.FDM_SIMPLE,
      marginPercent: 40,
    },
  },
  {
    title: "Тираж брелоков",
    story: "24 штуки PLA. Себестоимость тиража, не «ну рублей 15 за штуку».",
    input: {
      weightGrams: 192,
      costPerGram: 0.045,
      printTimeSec: 28_800,
      powerWatts: 350,
      electricityRatePerKwh: 0.25,
      depreciationPerHour: 1.5,
      postProcessingMins: 120,
      laborRatePerHour: 18,
      defectRiskFactor: DEFECT_RISK.FDM_SIMPLE,
      marginPercent: 40,
    },
  },
];

export function CalculatorPage() {
  const sessionStatus = useSelector(selectSessionStatus);
  const user = useSelector(selectSessionUser);
  const homeTo = sessionStatus === "authenticated" ? ROUTES.dashboard : ROUTES.login;
  const homeLabel = sessionStatus === "authenticated" ? "На главную" : "Вход в цех";
  const { data: workspace } = useGetWorkspaceByOwnerQuery(user?.id ?? skipToken);

  const [model, setModel] = useState<LoadedModel | null>(null);
  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [fileName, setFileName] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [uploadNote, setUploadNote] = useState<string | null>(null);
  const [sampleLoading, setSampleLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [canvas, setCanvas] = useState<HTMLCanvasElement | null>(null);

  const onCanvasReady = useCallback((node: HTMLCanvasElement | null) => {
    setCanvas(node);
  }, []);

  const analysis: MeshAnalysis | null = useMemo(() => {
    if (!model) return null;
    try {
      return analyzeMeshTriangles(extractTrianglePositions(model), {
        densityGPerCm3: DEFAULT_DENSITY,
        infillPercent: DEFAULT_INFILL,
      });
    } catch {
      return null;
    }
  }, [model]);

  function applyModel(loaded: LoadedModel, name: string, file: File) {
    setModel(loaded);
    setFileName(name);
    setSourceFile(file);
    setError(null);
    setUploadNote(null);
  }

  async function loadSampleCube() {
    setSampleLoading(true);
    setError(null);
    try {
      const response = await fetch("/samples/demo-cube.stl");
      if (!response.ok) throw new Error("Не удалось скачать демо-куб");
      const blob = await response.blob();
      const file = new File([blob], "demo-cube.stl", { type: "model/stl" });
      applyModel(await loadModelFile(file), file.name, file);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Ошибка демо-модели");
    } finally {
      setSampleLoading(false);
    }
  }

  async function uploadCurrentModel() {
    if (!workspace || !sourceFile) return;
    setUploading(true);
    setError(null);
    setUploadNote(null);
    try {
      // Даём Bounds/Orbit один кадр на отрисовку перед скрином.
      await new Promise((resolve) => requestAnimationFrame(() => resolve(undefined)));
      const thumbnail = await captureCanvasThumbnail(canvas);
      const uploaded = await uploadModelAssets({
        workspaceId: workspace.id,
        file: sourceFile,
        thumbnail,
      });
      setUploadNote(
        thumbnail
          ? `Сохранено: ${uploaded.stlFilePath}`
          : `Модель сохранена (${uploaded.stlFilePath}), превью не удалось снять`,
      );
    } catch (uploadError) {
      setError(uploadError instanceof Error ? uploadError.message : "Ошибка загрузки в Storage");
    } finally {
      setUploading(false);
    }
  }

  const canUpload = Boolean(workspace && sourceFile);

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
            Калькулятор
          </p>
          <h1 className="mt-2 text-3xl font-bold text-slate-900">Стоимость печати</h1>
          <p className="mt-3 max-w-2xl text-slate-600">
            Брось STL или OBJ — модель крутится локально. Объём и вес из геометрии (мм → см³, PLA{" "}
            {DEFAULT_DENSITY} г/см³, заполнение {DEFAULT_INFILL}%). В аккаунте можно сохранить файл
            и превью в Storage.
          </p>
        </div>

        <div>
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-sm font-medium text-slate-800">
              3D-превью{fileName ? ` · ${fileName}` : ""}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="secondary"
                size="sm"
                loading={sampleLoading}
                onClick={() => void loadSampleCube()}
              >
                Демо-куб
              </Button>
              {sessionStatus === "authenticated" ? (
                <Button
                  size="sm"
                  loading={uploading}
                  disabled={!canUpload}
                  onClick={() => void uploadCurrentModel()}
                >
                  В Storage
                </Button>
              ) : null}
            </div>
          </div>
          <ModelDropZone
            className="h-[420px]"
            onLoaded={(loaded, name, file) => applyModel(loaded, name, file)}
            onError={setError}
          >
            <ModelViewer model={model} className="h-full pb-12" onCanvasReady={onCanvasReady} />
          </ModelDropZone>
          {error ? <p className="mt-2 text-sm text-red-600">{error}</p> : null}
          {uploadNote ? <p className="mt-2 text-sm text-emerald-700">{uploadNote}</p> : null}
          {analysis ? (
            <dl className="mt-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <dt className="text-xs uppercase tracking-wide text-slate-500">Объём</dt>
                <dd className="mt-1 text-lg font-semibold text-slate-900">
                  {formatMoney(analysis.volumeCm3)} см³
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <dt className="text-xs uppercase tracking-wide text-slate-500">Габариты</dt>
                <dd className="mt-1 text-lg font-semibold text-slate-900">
                  {formatMoney(analysis.bbox.xMm)} × {formatMoney(analysis.bbox.yMm)} ×{" "}
                  {formatMoney(analysis.bbox.zMm)} мм
                </dd>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white px-4 py-3">
                <dt className="text-xs uppercase tracking-wide text-slate-500">
                  Вес (оценка, {DEFAULT_INFILL}% infill)
                </dt>
                <dd className="mt-1 text-lg font-semibold text-slate-900">
                  {formatMoney(analysis.weightGrams)} г
                </dd>
              </div>
            </dl>
          ) : null}
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          {SAMPLES.map((sample) => {
            const cost = calculateCost(sample.input);
            const price = calculatePrice(sample.input);
            return (
              <article
                key={sample.title}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <h2 className="font-semibold text-slate-900">{sample.title}</h2>
                <p className="mt-2 text-sm text-slate-500">{sample.story}</p>
                <dl className="mt-4 space-y-1 text-sm text-slate-600">
                  <div className="flex justify-between">
                    <dt>Вес</dt>
                    <dd>{sample.input.weightGrams} г</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Печать</dt>
                    <dd>{Math.round(sample.input.printTimeSec / 3600)} ч</dd>
                  </div>
                  <div className="flex justify-between">
                    <dt>Себестоимость</dt>
                    <dd>{formatMoney(cost)} BYN</dd>
                  </div>
                </dl>
                <p className="mt-4 text-2xl font-semibold text-slate-900">
                  {formatMoney(price)} BYN
                </p>
                <p className="mt-1 text-xs text-slate-500">цена клиенту при марже 40%</p>
              </article>
            );
          })}
        </div>

        <p className="text-sm text-slate-500">
          Канбан, склад и парк принтеров —{" "}
          <Link to={homeTo} className="font-medium text-slate-800 underline">
            {homeLabel.toLowerCase()}
          </Link>
          .
        </p>
      </section>
    </div>
  );
}
