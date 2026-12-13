import { useState } from "react";
import type { AnalyticsRange, HourlyUsagePoint, WeeklyUsagePoint } from "../types/tank";

interface ConsumptionChartsProps {
  dailySeries: HourlyUsagePoint[];
  weeklySeries: WeeklyUsagePoint[];
}

export function ConsumptionCharts({ dailySeries, weeklySeries }: ConsumptionChartsProps) {
  const [range, setRange] = useState<AnalyticsRange>("daily");
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const totalDailyConsumption = dailySeries.reduce((acc, p) => acc + p.consumptionLiters, 0);
  const totalDailyInflow = dailySeries.reduce((acc, p) => acc + p.inflowLiters, 0);
  const peakHour = dailySeries.reduce(
    (max, p) => (p.consumptionLiters > max.consumptionLiters ? p : max),
    dailySeries[0]
  );

  const totalWeeklyConsumption = weeklySeries.reduce((acc, p) => acc + p.consumptionLiters, 0);
  const totalPreviousWeek = weeklySeries.reduce((acc, p) => acc + p.previousWeekLiters, 0);
  const totalRainHarvested = weeklySeries.reduce((acc, p) => acc + p.rainHarvestedLiters, 0);
  const weekDeltaPct =
    totalPreviousWeek > 0
      ? ((totalWeeklyConsumption - totalPreviousWeek) / totalPreviousWeek) * 100
      : 0;

  const width = 760;
  const height = 240;
  const padLeft = 46;
  const padRight = 20;
  const padTop = 20;
  const padBottom = 30;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const maxDailyVal = Math.max(
    140,
    ...dailySeries.map((d) => Math.max(d.consumptionLiters, d.inflowLiters * 0.35))
  );
  const maxWeeklyVal = Math.max(
    1600,
    ...weeklySeries.map((w) => Math.max(w.consumptionLiters, w.previousWeekLiters))
  );

  return (
    <section
      id="analytics"
      aria-label="Daily and weekly water consumption analytics"
      className="rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm shadow-sky-900/5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-sky-700">
            Consumption Telemetry & Trends
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#0B2545]">
            Daily & Weekly Water Analytics
          </h2>
        </div>

        <div
          role="group"
          aria-label="Analytics range selector"
          className="flex items-center rounded-xl border border-sky-200 bg-[#F4F9FE] p-1"
        >
          <button
            type="button"
            onClick={() => {
              setRange("daily");
              setHoveredIndex(null);
            }}
            className={`min-h-[36px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              range === "daily"
                ? "bg-sky-600 text-white shadow-sm"
                : "text-slate-600 hover:text-[#0B2545]"
            }`}
          >
            Daily (24h)
          </button>
          <button
            type="button"
            onClick={() => {
              setRange("weekly");
              setHoveredIndex(null);
            }}
            className={`min-h-[36px] rounded-lg px-3.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              range === "weekly"
                ? "bg-sky-600 text-white shadow-sm"
                : "text-slate-600 hover:text-[#0B2545]"
            }`}
          >
            Weekly (7d)
          </button>
        </div>
      </div>

      {/* Summary KPI Row */}
      {range === "daily" ? (
        <div className="my-5 grid grid-cols-2 gap-4 border-y border-sky-100 py-4 sm:grid-cols-4">
          <div>
            <div className="text-xs text-slate-500">24h Consumption</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#0B2545] tabular-nums">
              {totalDailyConsumption.toLocaleString()} L
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">24h Pump Inflow</div>
            <div className="mt-1 font-mono text-xl font-bold text-sky-700 tabular-nums">
              {totalDailyInflow.toLocaleString()} L
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Peak Draw Hour</div>
            <div className="mt-1 font-mono text-xl font-bold text-blue-700 tabular-nums">
              {peakHour?.hourLabel} ({peakHour?.consumptionLiters} L)
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Hourly Average</div>
            <div className="mt-1 font-mono text-xl font-bold text-slate-700 tabular-nums">
              {Math.round(totalDailyConsumption / 24)} L/hr
            </div>
          </div>
        </div>
      ) : (
        <div className="my-5 grid grid-cols-2 gap-4 border-y border-sky-100 py-4 sm:grid-cols-4">
          <div>
            <div className="text-xs text-slate-500">7-Day Total Usage</div>
            <div className="mt-1 font-mono text-xl font-bold text-[#0B2545] tabular-nums">
              {totalWeeklyConsumption.toLocaleString()} L
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Vs. Prior Week</div>
            <div
              className={`mt-1 font-mono text-xl font-bold tabular-nums ${
                weekDeltaPct <= 0 ? "text-emerald-700" : "text-amber-700"
              }`}
            >
              {weekDeltaPct > 0 ? "+" : ""}
              {weekDeltaPct.toFixed(1)}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Rainwater Offset</div>
            <div className="mt-1 font-mono text-xl font-bold text-sky-700 tabular-nums">
              {totalRainHarvested.toLocaleString()} L
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-500">Daily Average</div>
            <div className="mt-1 font-mono text-xl font-bold text-slate-700 tabular-nums">
              {Math.round(totalWeeklyConsumption / 7).toLocaleString()} L/d
            </div>
          </div>
        </div>
      )}

      {/* Chart Area */}
      <div className="relative">
        {range === "daily" ? (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[245px] w-full overflow-visible"
            role="img"
            aria-label="24-hour water consumption bar and tank level chart"
          >
            <defs>
              <linearGradient id="dailyBarGradLight" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padTop + (1 - frac) * innerH;
              const val = Math.round(frac * maxDailyVal);
              return (
                <g key={frac}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="rgba(2, 132, 199, 0.14)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-500 font-mono text-[10px]"
                  >
                    {val}L
                  </text>
                </g>
              );
            })}

            {dailySeries.map((pt, idx) => {
              const slotW = innerW / dailySeries.length;
              const barW = Math.max(10, slotW * 0.58);
              const x = padLeft + idx * slotW + (slotW - barW) / 2;
              const barH = (pt.consumptionLiters / maxDailyVal) * innerH;
              const y = padTop + innerH - barH;
              const isHovered = hoveredIndex === idx;

              return (
                <g
                  key={pt.hourLabel}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={x}
                    y={y}
                    width={barW}
                    height={Math.max(2, barH)}
                    rx="3"
                    fill="url(#dailyBarGradLight)"
                    opacity={hoveredIndex === null || isHovered ? 0.95 : 0.4}
                    className="transition-opacity duration-150"
                  />
                  {idx % 3 === 0 && (
                    <text
                      x={x + barW / 2}
                      y={height - 8}
                      textAnchor="middle"
                      className="fill-slate-500 font-mono text-[10px]"
                    >
                      {pt.hourLabel}
                    </text>
                  )}
                </g>
              );
            })}

            <path
              d={dailySeries
                .map((pt, idx) => {
                  const slotW = innerW / dailySeries.length;
                  const x = padLeft + idx * slotW + slotW / 2;
                  const y = padTop + ((100 - pt.tankLevelPercent) / 100) * innerH;
                  return `${idx === 0 ? "M" : "L"} ${x.toFixed(1)} ${y.toFixed(1)}`;
                })
                .join(" ")}
              fill="none"
              stroke="#0891B2"
              strokeWidth="2.25"
              strokeDasharray="4 3"
              opacity="0.9"
            />

            {hoveredIndex !== null && dailySeries[hoveredIndex] && (() => {
              const pt = dailySeries[hoveredIndex];
              const slotW = innerW / dailySeries.length;
              const rawX = padLeft + hoveredIndex * slotW + slotW / 2 - 74;
              const tx = Math.max(padLeft, Math.min(width - 156, rawX));
              return (
                <g transform={`translate(${tx}, 4)`} className="pointer-events-none">
                  <rect width="152" height="44" rx="6" fill="#0B2545" />
                  <text x="10" y="18" className="fill-white font-mono text-[11px] font-semibold">
                    {pt.hourLabel} · Draw {pt.consumptionLiters} L
                  </text>
                  <text x="10" y="34" className="fill-cyan-300 font-mono text-[10px]">
                    Tank {pt.tankLevelPercent}% · In +{pt.inflowLiters}L
                  </text>
                </g>
              );
            })()}
          </svg>
        ) : (
          <svg
            viewBox={`0 0 ${width} ${height}`}
            className="h-[245px] w-full overflow-visible"
            role="img"
            aria-label="Weekly water consumption comparison chart"
          >
            <defs>
              <linearGradient id="weeklyCurrentGradLight" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#0EA5E9" />
                <stop offset="100%" stopColor="#1D4ED8" />
              </linearGradient>
            </defs>

            {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
              const y = padTop + (1 - frac) * innerH;
              const val = Math.round(frac * maxWeeklyVal);
              return (
                <g key={frac}>
                  <line
                    x1={padLeft}
                    y1={y}
                    x2={width - padRight}
                    y2={y}
                    stroke="rgba(2, 132, 199, 0.14)"
                    strokeDasharray="3 3"
                  />
                  <text
                    x={padLeft - 8}
                    y={y + 3}
                    textAnchor="end"
                    className="fill-slate-500 font-mono text-[10px]"
                  >
                    {val}L
                  </text>
                </g>
              );
            })}

            {weeklySeries.map((pt, idx) => {
              const slotW = innerW / weeklySeries.length;
              const barW = Math.min(26, slotW * 0.28);
              const centerX = padLeft + idx * slotW + slotW / 2;

              const prevH = (pt.previousWeekLiters / maxWeeklyVal) * innerH;
              const currH = (pt.consumptionLiters / maxWeeklyVal) * innerH;
              const rainH = (pt.rainHarvestedLiters / maxWeeklyVal) * innerH;
              const isHovered = hoveredIndex === idx;

              return (
                <g
                  key={pt.dayLabel}
                  onMouseEnter={() => setHoveredIndex(idx)}
                  onMouseLeave={() => setHoveredIndex(null)}
                  className="cursor-pointer"
                >
                  <rect
                    x={centerX - barW - 3}
                    y={padTop + innerH - prevH}
                    width={barW}
                    height={prevH}
                    rx="3"
                    fill="#CBD5E1"
                    opacity={hoveredIndex === null || isHovered ? 0.95 : 0.45}
                  />
                  <rect
                    x={centerX + 3}
                    y={padTop + innerH - currH}
                    width={barW}
                    height={currH}
                    rx="3"
                    fill="url(#weeklyCurrentGradLight)"
                    opacity={hoveredIndex === null || isHovered ? 1 : 0.45}
                  />
                  <rect
                    x={centerX + 3}
                    y={padTop + innerH - rainH}
                    width={barW}
                    height={rainH}
                    rx="2"
                    fill="#10B981"
                    opacity="0.88"
                  />
                  <text
                    x={centerX}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-slate-600 font-mono text-[11px]"
                  >
                    {pt.dayLabel}
                  </text>
                </g>
              );
            })}

            {hoveredIndex !== null && weeklySeries[hoveredIndex] && (() => {
              const pt = weeklySeries[hoveredIndex];
              const slotW = innerW / weeklySeries.length;
              const rawX = padLeft + hoveredIndex * slotW + slotW / 2 - 86;
              const tx = Math.max(padLeft, Math.min(width - 180, rawX));
              return (
                <g transform={`translate(${tx}, 4)`} className="pointer-events-none">
                  <rect width="176" height="46" rx="6" fill="#0B2545" />
                  <text x="10" y="18" className="fill-white font-mono text-[11px] font-semibold">
                    {pt.dayLabel}: {pt.consumptionLiters} L (Prior {pt.previousWeekLiters} L)
                  </text>
                  <text x="10" y="34" className="fill-emerald-300 font-mono text-[10px]">
                    Rain Offset {pt.rainHarvestedLiters} L · {pt.motorCycles} cycles
                  </text>
                </g>
              );
            })()}
          </svg>
        )}
      </div>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-4 border-t border-sky-100 pt-3 text-xs text-slate-600">
        {range === "daily" ? (
          <div className="flex flex-wrap items-center gap-5">
            <span className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-500" />
              <span>Hourly Consumption (L)</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="inline-block h-0.5 w-4 border-t-2 border-dashed border-cyan-600" />
              <span>Tank Reserve Curve (%)</span>
            </span>
          </div>
        ) : (
          <div className="flex flex-wrap items-center gap-5">
            <span className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-sky-500" />
              <span>This Week (L)</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-300" />
              <span>Prior Week (L)</span>
            </span>
            <span className="flex items-center gap-2">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-emerald-500" />
              <span>Rainwater Harvest Offset</span>
            </span>
          </div>
        )}
        <span>Hover bars for exact breakdown</span>
      </div>
    </section>
  );
}
