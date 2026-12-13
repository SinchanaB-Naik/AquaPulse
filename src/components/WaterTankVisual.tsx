import { ArrowDownRight, ArrowUpRight, Droplets, Thermometer } from "lucide-react";
import type { SensorSource } from "../types/tank";

interface WaterTankVisualProps {
  levelPercent: number;
  capacityLiters: number;
  lowThreshold: number;
  highThreshold: number;
  inflowRateLpm: number;
  outflowRateLpm: number;
  temperatureC: number;
  motorOn: boolean;
  leakSuspected: boolean;
  overflowTripped: boolean;
  sensorSource: SensorSource;
}

export function WaterTankVisual({
  levelPercent,
  capacityLiters,
  lowThreshold,
  highThreshold,
  inflowRateLpm,
  outflowRateLpm,
  temperatureC,
  motorOn,
  leakSuspected,
  overflowTripped,
  sensorSource,
}: WaterTankVisualProps) {
  const clampedLevel = Math.max(0, Math.min(100, levelPercent));
  const currentLiters = Math.round((clampedLevel / 100) * capacityLiters);
  const netFlow = inflowRateLpm - outflowRateLpm;

  const tankStateLabel = overflowTripped
    ? "Overflow Guard Engaged"
    : leakSuspected
      ? "Abnormal Drop Detected"
      : motorOn
        ? "Actively Filling"
        : clampedLevel <= lowThreshold
          ? "Low Reserve"
          : "Nominal Level";

  const tankStateTextClass = overflowTripped
    ? "text-amber-700"
    : leakSuspected
      ? "text-rose-700"
      : motorOn
        ? "text-sky-700"
        : clampedLevel <= lowThreshold
          ? "text-amber-700"
          : "text-emerald-700";

  return (
    <section
      aria-label="Live water tank level monitor"
      className="flex flex-col justify-between rounded-2xl border border-sky-200/80 bg-gradient-to-b from-white to-[#F3FAFF] p-6 shadow-sm shadow-sky-900/5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-sky-700">
            Primary Reservoir · {sensorSource === "hardware" ? "Hardware Ultrasonic Feed" : "Simulated Telemetry"}
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#0B2545]">
            Main Overhead Tank
          </h2>
        </div>

        <div className="text-right">
          <div className={`text-sm font-semibold ${tankStateTextClass}`}>
            {tankStateLabel}
          </div>
          <div className="mt-0.5 font-mono text-xs text-slate-500 tabular-nums">
            Capacity {capacityLiters.toLocaleString()} L
          </div>
        </div>
      </div>

      {/* Central Vessel + Readout Split */}
      <div className="my-6 grid grid-cols-1 items-center gap-8 sm:grid-cols-12">
        {/* Animated Vessel */}
        <div className="sm:col-span-6 flex justify-center">
          <div className="relative h-[280px] w-full max-w-[220px] overflow-hidden rounded-2xl border-2 border-sky-200 bg-white shadow-inner">
            <div className="pointer-events-none absolute inset-y-4 right-2 z-20 flex flex-col justify-between text-right font-mono text-[10px] text-slate-400 tabular-nums">
              <span>100%</span>
              <span>75%</span>
              <span>50%</span>
              <span>25%</span>
              <span>0%</span>
            </div>

            {/* Overflow High Cutoff Line */}
            <div
              className="pointer-events-none absolute inset-x-0 z-20 border-t border-dashed border-amber-500 transition-all duration-300"
              style={{ bottom: `${highThreshold}%` }}
            >
              <span className="ml-2 -mt-4 inline-block font-mono text-[10px] font-semibold text-amber-700 tabular-nums">
                Cutoff {highThreshold}%
              </span>
            </div>

            {/* Auto-ON Low Threshold Line */}
            <div
              className="pointer-events-none absolute inset-x-0 z-20 border-t border-dashed border-sky-600/70 transition-all duration-300"
              style={{ bottom: `${lowThreshold}%` }}
            >
              <span className="ml-2 mt-0.5 inline-block font-mono text-[10px] font-semibold text-sky-700 tabular-nums">
                Auto-ON {lowThreshold}%
              </span>
            </div>

            {/* Rising Water Column */}
            <div
              className="absolute inset-x-0 bottom-0 z-10 transition-all duration-500 ease-out"
              style={{ height: `${clampedLevel}%` }}
            >
              <div className="pointer-events-none absolute -top-5 left-0 h-6 w-[200%] animate-wave-slow opacity-60">
                <svg viewBox="0 0 1200 48" preserveAspectRatio="none" className="h-full w-full fill-cyan-300">
                  <path d="M0,24 C150,48 300,0 450,24 C600,48 750,0 900,24 C1050,48 1150,12 1200,24 L1200,48 L0,48 Z" />
                </svg>
              </div>

              <div className="pointer-events-none absolute -top-4 left-0 h-6 w-[200%] animate-wave-fast">
                <svg viewBox="0 0 1200 48" preserveAspectRatio="none" className="h-full w-full fill-sky-500">
                  <path d="M0,20 C180,0 320,44 500,20 C680,-4 820,42 1000,20 C1100,8 1160,18 1200,20 L1200,48 L0,48 Z" />
                </svg>
              </div>

              <div
                className={`h-full w-full bg-gradient-to-b ${
                  leakSuspected
                    ? "from-sky-500 via-blue-600 to-slate-800"
                    : "from-sky-500 via-sky-600 to-blue-700"
                }`}
              />
            </div>

            {/* Center Percentage Overlay */}
            <div className="pointer-events-none relative z-30 flex h-full flex-col items-center justify-center">
              <span
                className={`font-mono text-4xl font-bold tracking-tight tabular-nums ${
                  clampedLevel > 46 ? "text-white drop-shadow" : "text-[#0B2545]"
                }`}
              >
                {clampedLevel.toFixed(1)}%
              </span>
              <span
                className={`mt-1 font-mono text-xs font-semibold tabular-nums ${
                  clampedLevel > 42 ? "text-sky-50" : "text-sky-700"
                }`}
              >
                {currentLiters.toLocaleString()} L
              </span>
            </div>
          </div>
        </div>

        {/* Live Telemetry Breakdown */}
        <div className="sm:col-span-6 space-y-5">
          <div>
            <span className="text-xs font-medium text-slate-500">Available Volume</span>
            <div className="mt-1 font-mono text-3xl font-bold text-[#0B2545] tabular-nums">
              {currentLiters.toLocaleString()}{" "}
              <span className="text-base font-medium text-slate-500">
                / {capacityLiters.toLocaleString()} L
              </span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-sky-100 pt-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <ArrowUpRight className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                <span>Inflow Rate</span>
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-sky-700 tabular-nums">
                +{inflowRateLpm.toFixed(1)} L/m
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <ArrowDownRight className="h-3.5 w-3.5 text-blue-600" aria-hidden="true" />
                <span>Outflow Rate</span>
              </div>
              <div className="mt-1 font-mono text-lg font-bold text-[#0B2545] tabular-nums">
                -{outflowRateLpm.toFixed(1)} L/m
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4 border-t border-sky-100 pt-4">
            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Droplets className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                <span>Net Balance</span>
              </div>
              <div
                className={`mt-1 font-mono text-base font-bold tabular-nums ${
                  netFlow >= 0 ? "text-emerald-700" : "text-sky-700"
                }`}
              >
                {netFlow >= 0 ? "+" : ""}
                {netFlow.toFixed(1)} L/m
              </div>
            </div>

            <div>
              <div className="flex items-center gap-1.5 text-xs text-slate-500">
                <Thermometer className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                <span>Water Temp</span>
              </div>
              <div className="mt-1 font-mono text-base font-bold text-[#0B2545] tabular-nums">
                {temperatureC.toFixed(1)} °C
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-sky-100 pt-4 text-xs text-slate-600">
        <span>Pump Relay: {motorOn ? "Energized (Filling)" : "Standby"}</span>
        <span aria-hidden="true">·</span>
        <span className="font-mono tabular-nums">
          Headroom: {Math.max(0, capacityLiters - currentLiters).toLocaleString()} L
        </span>
      </div>
    </section>
  );
}
