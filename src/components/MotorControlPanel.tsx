import { Power, ShieldCheck, Sliders } from "lucide-react";
import type { MotorMode } from "../types/tank";

interface MotorControlPanelProps {
  motorOn: boolean;
  motorMode: MotorMode;
  lowThreshold: number;
  highThreshold: number;
  dryRunProtection: boolean;
  overflowTripped: boolean;
  motorCyclesToday: number;
  inflowRateLpm: number;
  levelPercent: number;
  onToggleMotor: () => void;
  onChangeMode: (mode: MotorMode) => void;
  onChangeLowThreshold: (val: number) => void;
  onChangeHighThreshold: (val: number) => void;
  onToggleDryRunProtection: () => void;
}

export function MotorControlPanel({
  motorOn,
  motorMode,
  lowThreshold,
  highThreshold,
  dryRunProtection,
  overflowTripped,
  motorCyclesToday,
  inflowRateLpm,
  levelPercent,
  onToggleMotor,
  onChangeMode,
  onChangeLowThreshold,
  onChangeHighThreshold,
  onToggleDryRunProtection,
}: MotorControlPanelProps) {
  return (
    <section
      aria-label="Smart motor automation control"
      className="flex flex-col justify-between rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm shadow-sky-900/5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-sky-700">
            Pump Relay Automation
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-[#0B2545]">
            Smart Motor Control
          </h3>
        </div>

        <div
          role="group"
          aria-label="Motor control mode"
          className="flex items-center rounded-xl border border-sky-200 bg-[#F4F9FE] p-1"
        >
          <button
            type="button"
            onClick={() => onChangeMode("auto")}
            className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              motorMode === "auto"
                ? "bg-sky-600 text-white shadow-sm"
                : "text-slate-600 hover:text-[#0B2545]"
            }`}
          >
            Auto Level
          </button>
          <button
            type="button"
            onClick={() => onChangeMode("manual")}
            className={`min-h-[34px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              motorMode === "manual"
                ? "bg-sky-600 text-white shadow-sm"
                : "text-slate-600 hover:text-[#0B2545]"
            }`}
          >
            Manual Override
          </button>
        </div>
      </div>

      {/* Primary Power Readout & Action */}
      <div className="my-5 flex flex-wrap items-center justify-between gap-4 border-y border-sky-100 py-5">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`font-mono text-2xl font-bold tracking-tight ${
                motorOn ? "text-emerald-700" : "text-[#0B2545]"
              }`}
            >
              {motorOn ? "MOTOR ON" : "MOTOR OFF"}
            </span>
          </div>
          <p className="mt-1 text-xs text-slate-600">
            {overflowTripped
              ? "Locked OFF by automatic overflow guard"
              : motorMode === "auto"
                ? `Auto-starts below ${lowThreshold}% · Stops at ${highThreshold}%`
                : "Manual override active · Threshold auto-trigger paused"}
          </p>
        </div>

        <button
          type="button"
          onClick={onToggleMotor}
          disabled={overflowTripped && !motorOn}
          className={`inline-flex min-h-[44px] items-center gap-2.5 rounded-xl px-5 py-2.5 text-sm font-semibold transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 ${
            overflowTripped && !motorOn
              ? "cursor-not-allowed bg-slate-100 text-slate-400"
              : motorOn
                ? "bg-rose-600 text-white hover:bg-rose-500 shadow-sm"
                : "bg-gradient-to-r from-sky-600 to-cyan-600 text-white hover:from-sky-500 hover:to-cyan-500 shadow-sm"
          }`}
        >
          <Power className="h-4 w-4" aria-hidden="true" />
          <span>{motorOn ? "Turn Motor OFF" : "Turn Motor ON"}</span>
        </button>
      </div>

      {/* Threshold Sliders */}
      <div className="space-y-4">
        <div>
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="low-threshold-slider" className="flex items-center gap-1.5 font-medium text-slate-700">
              <Sliders className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
              <span>Auto-ON Low Threshold</span>
            </label>
            <span className="font-mono font-bold text-sky-700 tabular-nums">
              {lowThreshold}%
            </span>
          </div>
          <input
            id="low-threshold-slider"
            type="range"
            min={10}
            max={Math.min(50, highThreshold - 15)}
            value={lowThreshold}
            onChange={(e) => onChangeLowThreshold(Number(e.target.value))}
            className="mt-2 h-2 w-full cursor-pointer accent-sky-600"
          />
        </div>

        <div>
          <div className="flex items-center justify-between text-xs">
            <label htmlFor="high-threshold-slider" className="flex items-center gap-1.5 font-medium text-slate-700">
              <Sliders className="h-3.5 w-3.5 text-amber-600" aria-hidden="true" />
              <span>Overflow Cutoff Threshold (Auto-OFF)</span>
            </label>
            <span className="font-mono font-bold text-amber-700 tabular-nums">
              {highThreshold}%
            </span>
          </div>
          <input
            id="high-threshold-slider"
            type="range"
            min={Math.max(70, lowThreshold + 20)}
            max={98}
            value={highThreshold}
            onChange={(e) => onChangeHighThreshold(Number(e.target.value))}
            className="mt-2 h-2 w-full cursor-pointer accent-amber-500"
          />
        </div>
      </div>

      {/* Footer Metrics + Dry-Run Guard */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t border-sky-100 pt-4 text-xs">
        <div className="flex items-center gap-4 text-slate-600 font-mono tabular-nums">
          <span>Pump Flow: {motorOn ? `+${inflowRateLpm.toFixed(0)} L/m` : "0 L/m"}</span>
          <span aria-hidden="true">·</span>
          <span>Cycles Today: {motorCyclesToday}</span>
          <span aria-hidden="true">·</span>
          <span>Level: {levelPercent.toFixed(0)}%</span>
        </div>

        <button
          type="button"
          onClick={onToggleDryRunProtection}
          className={`inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
            dryRunProtection
              ? "border-emerald-200 bg-emerald-50 text-emerald-700"
              : "border-slate-200 bg-slate-50 text-slate-500"
          }`}
        >
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Dry-Run Guard: {dryRunProtection ? "Active" : "Off"}</span>
        </button>
      </div>
    </section>
  );
}
