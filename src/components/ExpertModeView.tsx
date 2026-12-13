import { Activity, Cpu, Database, Radio, Server, ShieldCheck } from "lucide-react";
import type {
  AiPredictionResult,
  AnomalyLogEntry,
  HardwareBridgeStatus,
  MotorMode,
  SensorSource,
} from "../types/tank";

interface ExpertModeViewProps {
  sensorSource: SensorSource;
  hardwareStatus: HardwareBridgeStatus;
  levelPercent: number;
  capacityLiters: number;
  inflowRateLpm: number;
  outflowRateLpm: number;
  temperatureC: number;
  motorOn: boolean;
  motorMode: MotorMode;
  lowThreshold: number;
  highThreshold: number;
  dryRunProtection: boolean;
  motorCyclesToday: number;
  leakSuspected: boolean;
  overflowTripped: boolean;
  unexplainedDropLpm: number;
  anomalyLogs: AnomalyLogEntry[];
  aiPrediction: AiPredictionResult | null;
  onChangeSource: (src: SensorSource) => void;
  onOpenHardwareModal: () => void;
  onRunAiForecast: () => void;
  aiLoading: boolean;
}

export function ExpertModeView({
  sensorSource,
  hardwareStatus,
  levelPercent,
  capacityLiters,
  inflowRateLpm,
  outflowRateLpm,
  temperatureC,
  motorOn,
  motorMode,
  lowThreshold,
  highThreshold,
  dryRunProtection,
  motorCyclesToday,
  leakSuspected,
  overflowTripped,
  unexplainedDropLpm,
  anomalyLogs,
  aiPrediction,
  onChangeSource,
  onOpenHardwareModal,
  onRunAiForecast,
  aiLoading,
}: ExpertModeViewProps) {
  const currentLiters = (levelPercent / 100) * capacityLiters;
  const netFlowLpm = inflowRateLpm - outflowRateLpm;

  const liveJsonPayload = {
    source: sensorSource,
    deviceId:
      sensorSource === "hardware" && hardwareStatus.reading
        ? hardwareStatus.reading.deviceId
        : "SIM-HYDRAULIC-01",
    levelPercent: Number(levelPercent.toFixed(2)),
    volumeLiters: Number(currentLiters.toFixed(1)),
    capacityLiters,
    inflowRateLpm: Number(inflowRateLpm.toFixed(2)),
    outflowRateLpm: Number(outflowRateLpm.toFixed(2)),
    netFlowLpm: Number(netFlowLpm.toFixed(2)),
    temperatureC,
    relay: {
      motorOn,
      mode: motorMode,
      lowThresholdPct: lowThreshold,
      highCutoffPct: highThreshold,
      dryRunGuard: dryRunProtection,
      cyclesToday: motorCyclesToday,
    },
    safety: {
      leakSuspected,
      residualVarianceLpm: Number(unexplainedDropLpm.toFixed(2)),
      overflowTripped,
    },
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">
            Level 3 · Engineering & Telemetry Console
          </p>
          <h1 className="mt-1 font-display text-2xl font-bold text-[#0B2545] sm:text-3xl">
            Expert Mode & System Architecture
          </h1>
          <p className="mt-1.5 max-w-2xl text-sm text-slate-600">
            Raw hydraulic telemetry, hardware webhook integration, anomaly residuals, and full-stack AI inference diagnostics.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div
            role="group"
            aria-label="Expert telemetry source switcher"
            className="flex items-center rounded-xl border border-sky-200 bg-white p-1 shadow-sm"
          >
            <button
              type="button"
              onClick={() => onChangeSource("simulated")}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                sensorSource === "simulated"
                  ? "bg-sky-600 text-white"
                  : "text-slate-600 hover:text-[#0B2545]"
              }`}
            >
              Simulated Feed
            </button>
            <button
              type="button"
              onClick={() => onChangeSource("hardware")}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                sensorSource === "hardware"
                  ? "bg-emerald-600 text-white"
                  : "text-slate-600 hover:text-[#0B2545]"
              }`}
            >
              Hardware Webhook
            </button>
          </div>

          <button
            type="button"
            onClick={onOpenHardwareModal}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-sky-200 bg-white px-4 py-2 text-xs font-semibold text-[#0B2545] shadow-sm hover:border-sky-400 hover:bg-sky-50 cursor-pointer whitespace-nowrap"
          >
            <Radio className="h-4 w-4 text-sky-600" aria-hidden="true" />
            <span>Configure Hardware Endpoint</span>
          </button>
        </div>
      </div>

      {/* Engineering Telemetry Matrix */}
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-2xl border border-sky-200/80 bg-white p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500">Ultrasonic Level</div>
          <div className="mt-1 font-mono text-xl font-bold text-[#0B2545] tabular-nums">
            {levelPercent.toFixed(2)}%
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
            {currentLiters.toFixed(0)} L
          </div>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-white p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500">Inflow Rate</div>
          <div className="mt-1 font-mono text-xl font-bold text-sky-700 tabular-nums">
            +{inflowRateLpm.toFixed(2)}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500">L / min</div>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-white p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500">Outflow Rate</div>
          <div className="mt-1 font-mono text-xl font-bold text-[#0B2545] tabular-nums">
            -{outflowRateLpm.toFixed(2)}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500">L / min</div>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-white p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500">Net Mass Balance</div>
          <div
            className={`mt-1 font-mono text-xl font-bold tabular-nums ${
              netFlowLpm >= 0 ? "text-emerald-700" : "text-amber-700"
            }`}
          >
            {netFlowLpm >= 0 ? "+" : ""}
            {netFlowLpm.toFixed(2)}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500">L / min</div>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-white p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500">Leak Residual</div>
          <div
            className={`mt-1 font-mono text-xl font-bold tabular-nums ${
              leakSuspected ? "text-rose-700" : "text-emerald-700"
            }`}
          >
            {leakSuspected ? `-${unexplainedDropLpm.toFixed(2)}` : "0.00"}
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500">L / min delta</div>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-white p-4 shadow-sm">
          <div className="text-[11px] font-medium text-slate-500">Water Temp & Cycles</div>
          <div className="mt-1 font-mono text-xl font-bold text-[#0B2545] tabular-nums">
            {temperatureC.toFixed(1)}°C
          </div>
          <div className="mt-0.5 font-mono text-[11px] text-slate-500 tabular-nums">
            {motorCyclesToday} pump cycles
          </div>
        </div>
      </div>

      {/* System Architecture Pipeline */}
      <section className="rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg font-bold text-[#0B2545]">
              Full-Stack IoT & AI Pipeline Architecture
            </h2>
            <p className="mt-0.5 text-xs text-slate-600">
              End-to-end telemetry flow from ultrasonic/flow transducers to predictive inference
            </p>
          </div>
          <button
            type="button"
            onClick={onRunAiForecast}
            disabled={aiLoading}
            className="min-h-[38px] rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:from-sky-500 hover:to-cyan-500 disabled:opacity-50 cursor-pointer whitespace-nowrap"
          >
            {aiLoading ? "Running Gemini Inference..." : "Trigger AI Inference Check"}
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-4">
          <div className="rounded-xl border border-sky-100 bg-[#F4FAFF] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-800">
              <Cpu className="h-4 w-4 text-sky-600" aria-hidden="true" />
              <span>01. Edge Sensing Layer</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Ultrasonic level transducer (JSN-SR04T) + Hall-effect YF-S201 inflow/outflow sensors sampled via ESP32, or deterministic hydraulic simulator.
            </p>
          </div>

          <div className="rounded-xl border border-sky-100 bg-[#F4FAFF] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-800">
              <Server className="h-4 w-4 text-sky-600" aria-hidden="true" />
              <span>02. Express REST Ingestion</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Validated JSON telemetry ingested at <code className="font-mono text-sky-800">POST /api/sensors/reading</code> with 120s freshness heartbeat verification.
            </p>
          </div>

          <div className="rounded-xl border border-sky-100 bg-[#F4FAFF] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-800">
              <ShieldCheck className="h-4 w-4 text-sky-600" aria-hidden="true" />
              <span>03. Anomaly & Relay Engine</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Compares instantaneous drain against diurnal household baseline; enforces hysteresis pump automation ({lowThreshold}%–{highThreshold}%) and overflow cutoff.
            </p>
          </div>

          <div className="rounded-xl border border-sky-100 bg-[#F4FAFF] p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-sky-800">
              <Activity className="h-4 w-4 text-sky-600" aria-hidden="true" />
              <span>04. Gemini Predictive Layer</span>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              Structured-JSON inference via <code className="font-mono text-sky-800">/api/ai/predict</code> and <code className="font-mono text-sky-800">/api/ai/assistant</code> computes depletion curves and conservation plans.
            </p>
          </div>
        </div>
      </section>

      {/* Split: Live Telemetry Payload Inspector + Event Log */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <section className="lg:col-span-5 rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-sky-600" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[#0B2545]">
                Live State Payload (JSON)
              </h2>
            </div>
            <span className="font-mono text-[11px] text-slate-500">
              {sensorSource === "hardware" ? "HARDWARE" : "SIMULATED"}
            </span>
          </div>
          <pre className="mt-4 max-h-[300px] overflow-auto rounded-xl border border-sky-100 bg-[#0B2545] p-4 font-mono text-[11px] leading-relaxed text-sky-100">
            {JSON.stringify(liveJsonPayload, null, 2)}
          </pre>
          {aiPrediction && (
            <div className="mt-3 rounded-xl border border-sky-100 bg-[#F4FAFF] p-3 text-xs text-slate-700">
              <span className="font-semibold text-[#0B2545]">Last AI Forecast ({aiPrediction.updatedAt}): </span>
              <span>{aiPrediction.estimatedEmptyTimeLabel} · Peak {aiPrediction.peakDemandWindow}</span>
            </div>
          )}
        </section>

        <section className="lg:col-span-7 rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-base font-bold text-[#0B2545]">
              Safety & Hydraulic Event Audit Log
            </h2>
            <span className="font-mono text-xs text-slate-500 tabular-nums">
              {anomalyLogs.length} events
            </span>
          </div>

          {anomalyLogs.length === 0 ? (
            <div className="mt-6 rounded-xl border border-dashed border-sky-200 bg-[#F7FBFF] p-6 text-center text-xs text-slate-600">
              No fault or cutoff events recorded yet. Trigger a test leak or overflow event in Smart Control to inspect real-time audit logs.
            </div>
          ) : (
            <div className="mt-4 overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-sky-100 text-slate-500">
                    <th className="py-2 pr-3 font-semibold">Event Type</th>
                    <th className="py-2 pr-3 font-semibold">Source</th>
                    <th className="py-2 pr-3 font-semibold">Status</th>
                    <th className="py-2 pr-3 text-right font-semibold">Delta</th>
                    <th className="py-2 text-right font-semibold">Timestamp</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-100">
                  {anomalyLogs.map((entry) => (
                    <tr key={entry.id} className="h-[40px] hover:bg-sky-50/60">
                      <td className="py-2 pr-3 font-semibold text-[#0B2545]">{entry.type}</td>
                      <td className="py-2 pr-3 text-slate-600">
                        {entry.source === "hardware" ? "Hardware" : "Simulated"}
                      </td>
                      <td className="py-2 pr-3">
                        <span
                          className={
                            entry.status === "Active"
                              ? "font-semibold text-amber-700"
                              : "font-medium text-emerald-700"
                          }
                        >
                          {entry.status}
                        </span>
                      </td>
                      <td className="py-2 pr-3 text-right font-mono text-slate-700 tabular-nums">
                        {entry.rateDeltaLpm >= 0 ? "+" : ""}
                        {entry.rateDeltaLpm.toFixed(1)} L/m
                      </td>
                      <td className="py-2 text-right font-mono text-slate-500 tabular-nums">
                        {entry.timestamp}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
