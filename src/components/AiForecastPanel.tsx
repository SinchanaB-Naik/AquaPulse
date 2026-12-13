import { useState } from "react";
import { Clock, RefreshCw, TrendingDown } from "lucide-react";
import type { AiPredictionResult, ForecastPoint } from "../types/tank";

interface AiForecastPanelProps {
  liveLabel: string;
  liveHours: number;
  liveCurve: ForecastPoint[];
  aiPrediction: AiPredictionResult | null;
  aiLoading: boolean;
  aiError: string | null;
  onRunAiForecast: () => void;
}

export function AiForecastPanel({
  liveLabel,
  liveHours,
  liveCurve,
  aiPrediction,
  aiLoading,
  aiError,
  onRunAiForecast,
}: AiForecastPanelProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const curve = aiPrediction?.projectedCurve?.length ? aiPrediction.projectedCurve : liveCurve;
  const displayLabel = aiPrediction ? aiPrediction.estimatedEmptyTimeLabel : liveLabel;
  const peakWindow = aiPrediction ? aiPrediction.peakDemandWindow : "18:00 - 20:30";
  const confidence = aiPrediction ? aiPrediction.confidenceLevel : "Hydraulic Baseline";

  const width = 560;
  const height = 180;
  const padX = 36;
  const padY = 20;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  const points = curve.map((pt, idx) => {
    const x = padX + (idx / Math.max(1, curve.length - 1)) * innerW;
    const clamped = Math.max(0, Math.min(100, pt.predictedPercent));
    const y = padY + ((100 - clamped) / 100) * innerH;
    return { ...pt, x, y, clamped };
  });

  const linePath = points
    .map((p, idx) => `${idx === 0 ? "M" : "L"} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(" ");

  const areaPath =
    points.length > 1
      ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${(padY + innerH).toFixed(1)} L ${points[0].x.toFixed(1)} ${(padY + innerH).toFixed(1)} Z`
      : "";

  return (
    <section
      aria-label="AI water usage prediction and depletion forecast"
      className="flex flex-col justify-between rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm shadow-sky-900/5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-sky-700">
            Predictive Hydrology · {aiPrediction ? `AI Forecast (${confidence})` : "Live Estimate Model"}
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-[#0B2545]">
            AI Water Usage Prediction
          </h3>
        </div>

        <button
          type="button"
          onClick={onRunAiForecast}
          disabled={aiLoading}
          className="inline-flex min-h-[38px] items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:from-sky-500 hover:to-cyan-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${aiLoading ? "animate-spin" : ""}`} aria-hidden="true" />
          <span>{aiLoading ? "Forecasting..." : "Run AI Forecast"}</span>
        </button>
      </div>

      {/* Primary KPI Strip */}
      <div className="my-5 grid grid-cols-1 gap-4 border-y border-sky-100 py-4 sm:grid-cols-3">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Clock className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
            <span>Estimated Tank Empty</span>
          </div>
          <div className="mt-1 font-mono text-2xl font-bold text-[#0B2545] tabular-nums">
            {displayLabel}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
            Live estimate: {liveHours > 0 ? `${liveHours.toFixed(1)}h` : "Stable / Filling"}
          </div>
        </div>

        <div>
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <TrendingDown className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
            <span>Next Peak Demand</span>
          </div>
          <div className="mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums">
            {peakWindow}
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            Estimated household peak
          </div>
        </div>

        <div>
          <div className="text-xs text-slate-500">12-Hour Target Level (Est.)</div>
          <div className="mt-1 font-mono text-lg font-bold text-[#0B2545] tabular-nums">
            {points[points.length - 1]?.clamped.toFixed(1) ?? "0.0"}%
          </div>
          <div className="mt-0.5 text-[11px] text-slate-500">
            {aiPrediction ? `Updated ${aiPrediction.updatedAt}` : "Run AI Forecast for Gemini projection"}
          </div>
        </div>
      </div>

      {/* 12-Hour Forecast Curve SVG */}
      <div className="relative">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-[190px] w-full overflow-visible"
          role="img"
          aria-label="12-hour predicted tank level chart"
        >
          <defs>
            <linearGradient id="forecastFillLight" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#0EA5E9" stopOpacity="0.28" />
              <stop offset="100%" stopColor="#0284C7" stopOpacity="0.02" />
            </linearGradient>
          </defs>

          {[0, 25, 50, 75, 100].map((pct) => {
            const y = padY + ((100 - pct) / 100) * innerH;
            return (
              <g key={pct}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="rgba(2, 132, 199, 0.14)"
                  strokeDasharray="3 3"
                />
                <text
                  x={padX - 6}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-slate-500 font-mono text-[10px]"
                >
                  {pct}%
                </text>
              </g>
            );
          })}

          {areaPath && <path d={areaPath} fill="url(#forecastFillLight)" />}

          {linePath && (
            <path
              d={linePath}
              fill="none"
              stroke="#0284C7"
              strokeWidth="2.75"
              strokeDasharray={aiPrediction ? "none" : "5 4"}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          )}

          {points.map((pt, idx) => (
            <g
              key={pt.label}
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
              className="cursor-pointer"
            >
              <circle
                cx={pt.x}
                cy={pt.y}
                r={hoveredIdx === idx ? 5.5 : 3.75}
                className="fill-sky-600 stroke-white stroke-2 transition-all"
              />
              <text
                x={pt.x}
                y={height - 2}
                textAnchor="middle"
                className="fill-slate-500 font-mono text-[10px]"
              >
                {pt.label}
              </text>
              {hoveredIdx === idx && (
                <g transform={`translate(${Math.min(width - 96, Math.max(padX, pt.x - 38))}, ${Math.max(4, pt.y - 34)})`}>
                  <rect width="80" height="24" rx="6" fill="#0B2545" />
                  <text
                    x="40"
                    y="15.5"
                    textAnchor="middle"
                    className="fill-white font-mono text-[11px] font-semibold"
                  >
                    {pt.label}: {pt.clamped.toFixed(0)}%
                  </text>
                </g>
              )}
            </g>
          ))}
        </svg>
      </div>

      {aiError && (
        <div
          role="alert"
          className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs text-rose-800"
        >
          {aiError}
        </div>
      )}

      {!aiError && (
        <p className="mt-3 text-xs leading-relaxed text-slate-600">
          {aiPrediction?.summary ||
            "Live physics projection estimates depletion from current flow. Run AI Forecast to factor daily household demand patterns."}
        </p>
      )}
    </section>
  );
}
