import { AlertTriangle, CheckCircle2, Droplet, ShieldAlert, Waves } from "lucide-react";
import type { AnomalyLogEntry, SensorSource, SmartAlert } from "../types/tank";

interface LeakAndOverflowPanelProps {
  leakSuspected: boolean;
  overflowTripped: boolean;
  unexplainedDropLpm: number;
  highThreshold: number;
  levelPercent: number;
  sensorSource: SensorSource;
  alerts: SmartAlert[];
  anomalyLogs: AnomalyLogEntry[];
  onSimulateLeak: () => void;
  onSimulateSurge: () => void;
  onClearFaults: () => void;
  onAcknowledgeAlert: (id: string) => void;
}

export function LeakAndOverflowPanel({
  leakSuspected,
  overflowTripped,
  unexplainedDropLpm,
  highThreshold,
  levelPercent,
  sensorSource,
  alerts,
  anomalyLogs,
  onSimulateLeak,
  onSimulateSurge,
  onClearFaults,
  onAcknowledgeAlert,
}: LeakAndOverflowPanelProps) {
  const unacknowledged = alerts.filter((a) => !a.acknowledged);

  return (
    <section
      aria-label="Leakage detection and overflow prevention"
      className="rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm shadow-sky-900/5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-sky-700">
            Hydraulic Integrity & Safety
          </p>
          <h3 className="mt-1 font-display text-xl font-bold text-[#0B2545]">
            Leakage Detection & Overflow Guard
          </h3>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onSimulateLeak}
            disabled={sensorSource === "hardware"}
            title={
              sensorSource === "hardware"
                ? "Switch to Simulated mode to inject test faults"
                : "Inject an unexplained outflow spike to test leak detection"
            }
            className="min-h-[38px] rounded-xl border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition-colors hover:bg-rose-100 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Test Leak Alert
          </button>
          <button
            type="button"
            onClick={onSimulateSurge}
            disabled={sensorSource === "hardware"}
            title={
              sensorSource === "hardware"
                ? "Switch to Simulated mode to inject test faults"
                : "Raise tank level above cutoff to verify automatic overflow cutoff"
            }
            className="min-h-[38px] rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition-colors hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-40 whitespace-nowrap shrink-0 cursor-pointer"
          >
            Test Overflow Cutoff
          </button>
          {(leakSuspected || overflowTripped) && (
            <button
              type="button"
              onClick={onClearFaults}
              className="min-h-[38px] rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-1.5 text-xs font-semibold text-emerald-700 transition-colors hover:bg-emerald-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Resolve Faults
            </button>
          )}
        </div>
      </div>

      {/* Dual Status Strip */}
      <div className="mt-5 grid grid-cols-1 gap-6 border-y border-sky-100 py-5 md:grid-cols-2">
        <div className="flex items-start gap-3">
          {leakSuspected ? (
            <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" aria-hidden="true" />
          ) : (
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" aria-hidden="true" />
          )}
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
              <span>Pipe & Valve Integrity:</span>
              <span className={leakSuspected ? "text-rose-700" : "text-emerald-700"}>
                {leakSuspected ? "Leak Suspected" : "Nominal"}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {leakSuspected
                ? `Unexplained continuous drop of -${unexplainedDropLpm.toFixed(1)} L/min detected outside scheduled household draw.`
                : "Continuous ultrasonic gradient matches expected household demand curves with zero unscheduled night drain."}
            </p>
            <div className="mt-2 font-mono text-xs font-medium text-slate-700 tabular-nums">
              Residual Variance: {leakSuspected ? `-${unexplainedDropLpm.toFixed(2)} L/min` : "0.00 L/min"}
            </div>
          </div>
        </div>

        <div className="flex items-start gap-3 md:border-l md:border-sky-100 md:pl-6">
          {overflowTripped ? (
            <ShieldAlert className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" />
          ) : (
            <Waves className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" aria-hidden="true" />
          )}
          <div>
            <div className="flex items-center gap-2 text-sm font-bold text-[#0B2545]">
              <span>Automatic Overflow Prevention:</span>
              <span className={overflowTripped ? "text-amber-700" : "text-sky-700"}>
                {overflowTripped ? "Cutoff Tripped" : "Armed"}
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-slate-600">
              {overflowTripped
                ? `Level reached ${levelPercent.toFixed(1)}% (cutoff ${highThreshold}%). Motor relay automatically isolated to prevent spillage.`
                : `Relay automatically cuts pump power at ${highThreshold}% capacity (${Math.max(0, highThreshold - levelPercent).toFixed(1)}% safety margin remaining).`}
            </p>
            <div className="mt-2 font-mono text-xs font-medium text-slate-700 tabular-nums">
              Cutoff Setpoint: {highThreshold}% · Margin: {Math.max(0, highThreshold - levelPercent).toFixed(1)}%
            </div>
          </div>
        </div>
      </div>

      {/* Active Smart Alerts */}
      {unacknowledged.length > 0 && (
        <div className="mt-5 space-y-2.5">
          <h4 className="text-xs font-semibold text-slate-700">
            Active Smart Alerts ({unacknowledged.length})
          </h4>
          {unacknowledged.slice(0, 3).map((alert) => (
            <div
              key={alert.id}
              className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
                alert.severity === "critical"
                  ? "border-rose-200 bg-rose-50 text-rose-950"
                  : alert.severity === "warning"
                    ? "border-amber-200 bg-amber-50 text-amber-950"
                    : "border-sky-200 bg-sky-50 text-[#0B2545]"
              }`}
            >
              <div className="flex items-start gap-2.5">
                <Droplet className="mt-0.5 h-4 w-4 shrink-0 text-sky-600" aria-hidden="true" />
                <div>
                  <div className="font-semibold">
                    {alert.title}{" "}
                    <span className="font-mono font-normal opacity-75">
                      · {alert.timestamp} · {alert.source === "hardware" ? "Hardware" : "Simulated"}
                    </span>
                  </div>
                  <p className="mt-0.5 opacity-90">{alert.message}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => onAcknowledgeAlert(alert.id)}
                className="min-h-[34px] rounded-lg border border-sky-200 bg-white px-3 py-1 text-xs font-medium text-[#0B2545] hover:bg-sky-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                Acknowledge
              </button>
            </div>
          ))}
        </div>
      )}

      {/* Compact Anomaly Log Table */}
      <div className="mt-5">
        <div className="flex items-center justify-between">
          <h4 className="text-xs font-semibold text-slate-700">
            Recent Anomaly & Cutoff Log
          </h4>
          <span className="font-mono text-xs text-slate-500 tabular-nums">
            {anomalyLogs.length} events recorded
          </span>
        </div>

        {anomalyLogs.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">
            No abnormal drop or overflow cutoff events recorded in the current session.
          </p>
        ) : (
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-sky-100 text-slate-500">
                  <th className="py-2 pr-3 font-semibold">Event</th>
                  <th className="py-2 pr-3 font-semibold">Source</th>
                  <th className="py-2 pr-3 font-semibold">Status</th>
                  <th className="py-2 pr-3 text-right font-semibold">Delta</th>
                  <th className="py-2 text-right font-semibold">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sky-100">
                {anomalyLogs.slice(0, 4).map((entry) => (
                  <tr key={entry.id} className="h-[38px] text-[#0B2545] hover:bg-sky-50/50">
                    <td className="py-2 pr-3 font-medium">{entry.type}</td>
                    <td className="py-2 pr-3 text-slate-600">
                      {entry.source === "hardware" ? "Hardware" : "Simulated"}
                    </td>
                    <td className="py-2 pr-3">
                      <span
                        className={
                          entry.status === "Active" ? "text-amber-700 font-semibold" : "text-emerald-700 font-medium"
                        }
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="py-2 pr-3 text-right font-mono tabular-nums">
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
      </div>
    </section>
  );
}
