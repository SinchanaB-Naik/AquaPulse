import { useState } from "react";
import { CloudRain, Droplets } from "lucide-react";

interface RainwaterCalculatorProps {
  tankCapacityLiters: number;
  onApplyRainInflow: (liters: number) => void;
}

const ROOF_SURFACES = [
  { id: "metal", label: "Corrugated Metal / Slate", coeff: 0.88 },
  { id: "concrete", label: "Sealed Concrete Slab", coeff: 0.80 },
  { id: "tiled", label: "Clay / Ceramic Tiles", coeff: 0.75 },
  { id: "green", label: "Vegetated / Gravel Roof", coeff: 0.50 },
];

export function RainwaterCalculator({
  tankCapacityLiters,
  onApplyRainInflow,
}: RainwaterCalculatorProps) {
  const [unit, setUnit] = useState<"sqm" | "sqft">("sqm");
  const [roofAreaInput, setRoofAreaInput] = useState<number>(140);
  const [annualRainfallMm, setAnnualRainfallMm] = useState<number>(920);
  const [surfaceId, setSurfaceId] = useState<string>("metal");
  const [firstFlushEfficiency, setFirstFlushEfficiency] = useState<number>(90);
  const [dailyDemandLiters, setDailyDemandLiters] = useState<number>(520);
  const [waterRatePerKL, setWaterRatePerKL] = useState<number>(2.4);

  const areaSqm = unit === "sqm" ? roofAreaInput : roofAreaInput * 0.092903;
  const selectedSurface = ROOF_SURFACES.find((s) => s.id === surfaceId) ?? ROOF_SURFACES[0];

  const annualHarvestLiters = Math.round(
    areaSqm * annualRainfallMm * selectedSurface.coeff * (firstFlushEfficiency / 100)
  );
  const monthlyAvgLiters = Math.round(annualHarvestLiters / 12);
  const annualDemandLiters = dailyDemandLiters * 365;
  const demandOffsetPercent = Math.min(
    100,
    annualDemandLiters > 0 ? (annualHarvestLiters / annualDemandLiters) * 100 : 0
  );
  const tankFillsPerYear = tankCapacityLiters > 0 ? annualHarvestLiters / tankCapacityLiters : 0;
  const daysOfSupply = dailyDemandLiters > 0 ? annualHarvestLiters / dailyDemandLiters : 0;
  const annualSavingsUsd = (annualHarvestLiters / 1000) * waterRatePerKL;
  const singleStormYieldLiters = Math.round(areaSqm * 15 * selectedSurface.coeff * (firstFlushEfficiency / 100));

  return (
    <section
      id="rainwater"
      aria-label="Rainwater harvesting calculator"
      className="rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm shadow-sky-900/5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-sky-700">
            Catchment Yield & Municipal Offset
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#0B2545]">
            Rainwater Harvesting Calculator
          </h2>
        </div>

        <div className="flex items-center gap-3">
          <div
            role="group"
            aria-label="Roof area unit"
            className="flex items-center rounded-xl border border-sky-200 bg-[#F4F9FE] p-1"
          >
            <button
              type="button"
              onClick={() => {
                if (unit === "sqft") {
                  setRoofAreaInput(Math.round(roofAreaInput * 0.092903));
                  setUnit("sqm");
                }
              }}
              className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                unit === "sqm" ? "bg-sky-600 text-white" : "text-slate-600 hover:text-[#0B2545]"
              }`}
            >
              m²
            </button>
            <button
              type="button"
              onClick={() => {
                if (unit === "sqm") {
                  setRoofAreaInput(Math.round(roofAreaInput / 0.092903));
                  setUnit("sqft");
                }
              }}
              className={`min-h-[34px] rounded-lg px-2.5 text-xs font-semibold transition-colors cursor-pointer ${
                unit === "sqft" ? "bg-sky-600 text-white" : "text-slate-600 hover:text-[#0B2545]"
              }`}
            >
              sq ft
            </button>
          </div>

          <button
            type="button"
            onClick={() => onApplyRainInflow(Math.min(400, Math.max(60, Math.round(singleStormYieldLiters * 0.25))))}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:from-sky-500 hover:to-cyan-500 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
          >
            <CloudRain className="h-4 w-4" aria-hidden="true" />
            <span>Simulate Rain Inflow</span>
          </button>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-8 lg:grid-cols-12">
        <div className="space-y-4 lg:col-span-6">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="roof-area-input" className="block text-xs font-semibold text-slate-700">
                Roof Catchment Area ({unit === "sqm" ? "m²" : "sq ft"})
              </label>
              <input
                id="roof-area-input"
                type="number"
                min={10}
                max={20000}
                value={roofAreaInput}
                onChange={(e) => setRoofAreaInput(Math.max(1, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-sky-200 bg-[#F7FBFF] px-3 py-2.5 font-mono text-sm text-[#0B2545] focus:border-sky-500 focus:outline-none tabular-nums"
              />
            </div>

            <div>
              <label htmlFor="rainfall-input" className="block text-xs font-semibold text-slate-700">
                Annual Rainfall (mm/yr)
              </label>
              <input
                id="rainfall-input"
                type="number"
                min={50}
                max={5000}
                value={annualRainfallMm}
                onChange={(e) => setAnnualRainfallMm(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-sky-200 bg-[#F7FBFF] px-3 py-2.5 font-mono text-sm text-[#0B2545] focus:border-sky-500 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="roof-surface-select" className="block text-xs font-semibold text-slate-700">
                Roof Surface Material
              </label>
              <select
                id="roof-surface-select"
                value={surfaceId}
                onChange={(e) => setSurfaceId(e.target.value)}
                className="mt-1.5 w-full rounded-xl border border-sky-200 bg-[#F7FBFF] px-3 py-2.5 text-sm text-[#0B2545] focus:border-sky-500 focus:outline-none"
              >
                {ROOF_SURFACES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} ({s.coeff.toFixed(2)})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="daily-demand-input" className="block text-xs font-semibold text-slate-700">
                Household Daily Demand (L/day)
              </label>
              <input
                id="daily-demand-input"
                type="number"
                min={50}
                max={10000}
                value={dailyDemandLiters}
                onChange={(e) => setDailyDemandLiters(Math.max(10, Number(e.target.value) || 10))}
                className="mt-1.5 w-full rounded-xl border border-sky-200 bg-[#F7FBFF] px-3 py-2.5 font-mono text-sm text-[#0B2545] focus:border-sky-500 focus:outline-none tabular-nums"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <div className="flex items-center justify-between text-xs font-semibold text-slate-700">
                <label htmlFor="filter-eff-slider">First-Flush Filter Efficiency</label>
                <span className="font-mono text-sky-700 tabular-nums">
                  {firstFlushEfficiency}%
                </span>
              </div>
              <input
                id="filter-eff-slider"
                type="range"
                min={65}
                max={98}
                value={firstFlushEfficiency}
                onChange={(e) => setFirstFlushEfficiency(Number(e.target.value))}
                className="mt-2.5 h-2 w-full cursor-pointer accent-sky-600"
              />
            </div>

            <div>
              <label htmlFor="water-tariff-input" className="block text-xs font-semibold text-slate-700">
                Municipal Tariff ($ / 1,000 L)
              </label>
              <input
                id="water-tariff-input"
                type="number"
                step="0.1"
                min={0.2}
                max={25}
                value={waterRatePerKL}
                onChange={(e) => setWaterRatePerKL(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1.5 w-full rounded-xl border border-sky-200 bg-[#F7FBFF] px-3 py-2 font-mono text-sm text-[#0B2545] focus:border-sky-500 focus:outline-none tabular-nums"
              />
            </div>
          </div>
        </div>

        <div className="flex flex-col justify-between border-t border-sky-100 pt-5 lg:col-span-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-slate-500">
              <Droplets className="h-4 w-4 text-sky-600" aria-hidden="true" />
              <span>Estimated Annual Harvestable Yield</span>
            </div>
            <div className="mt-1 font-mono text-4xl font-bold text-[#0B2545] tabular-nums">
              {annualHarvestLiters.toLocaleString()}{" "}
              <span className="text-lg font-medium text-sky-700">L / yr</span>
            </div>
            <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
              Monthly average: {monthlyAvgLiters.toLocaleString()} L · Runoff coefficient {selectedSurface.coeff}
            </p>
          </div>

          <div className="my-5 grid grid-cols-2 gap-4 border-y border-sky-100 py-4 sm:grid-cols-3">
            <div>
              <div className="text-xs text-slate-500">Demand Offset</div>
              <div className="mt-1 font-mono text-xl font-bold text-emerald-700 tabular-nums">
                {demandOffsetPercent.toFixed(1)}%
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Tank Fill Cycles</div>
              <div className="mt-1 font-mono text-xl font-bold text-sky-700 tabular-nums">
                {tankFillsPerYear.toFixed(1)}× / yr
              </div>
            </div>
            <div>
              <div className="text-xs text-slate-500">Annual Savings</div>
              <div className="mt-1 font-mono text-xl font-bold text-[#0B2545] tabular-nums">
                ${annualSavingsUsd.toFixed(0)} / yr
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs font-medium text-slate-700">
              <span>Annual Household Coverage (~{Math.round(daysOfSupply)} days estimate)</span>
              <span className="font-mono font-bold text-sky-700 tabular-nums">
                {demandOffsetPercent.toFixed(0)}%
              </span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full bg-sky-100">
              <div
                className="h-full rounded-full bg-gradient-to-r from-sky-500 to-cyan-500 transition-all duration-300"
                style={{ width: `${demandOffsetPercent}%` }}
              />
            </div>
            <p className="text-xs text-slate-600">
              A moderate 15 mm rain shower yields roughly{" "}
              <span className="font-mono font-semibold text-sky-700 tabular-nums">
                {singleStormYieldLiters.toLocaleString()} L
              </span>{" "}
              for your {tankCapacityLiters.toLocaleString()} L reservoir (estimate).
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
