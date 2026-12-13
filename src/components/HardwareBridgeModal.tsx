import { useState } from "react";
import { Check, Copy, Radio, Unplug, X } from "lucide-react";
import type { HardwareBridgeStatus, SensorSource } from "../types/tank";

interface HardwareBridgeModalProps {
  open: boolean;
  onClose: () => void;
  sensorSource: SensorSource;
  hardwareStatus: HardwareBridgeStatus;
  onChangeSource: (source: SensorSource) => void;
  onRefreshHardware: () => Promise<void>;
}

export function HardwareBridgeModal({
  open,
  onClose,
  sensorSource,
  hardwareStatus,
  onChangeSource,
  onRefreshHardware,
}: HardwareBridgeModalProps) {
  const [testLevel, setTestLevel] = useState(64.5);
  const [testFlow, setTestFlow] = useState(2.2);
  const [sending, setSending] = useState(false);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  if (!open) return null;

  const endpointUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/sensors/reading`
      : "/api/sensors/reading";

  const curlSnippet = `curl -X POST "${endpointUrl}" \\
  -H "Content-Type: application/json" \\
  -d '{"deviceId":"ESP32-TANK-01","levelPercent":${testLevel},"flowRateLpm":${testFlow},"inflowRateLpm":0,"temperatureC":21.5,"motorOn":false}'`;

  async function handleSendSampleHardware() {
    setSending(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/sensors/reading", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deviceId: "ESP32-TANK-01",
          levelPercent: testLevel,
          flowRateLpm: testFlow,
          inflowRateLpm: 0,
          temperatureC: 21.8,
          motorOn: false,
        }),
      });
      if (!res.ok) throw new Error("Failed to send sensor reading.");
      await onRefreshHardware();
      onChangeSource("hardware");
      setFeedback("Hardware sensor payload ingested and active on dashboard.");
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : "Failed to push payload.");
    } finally {
      setSending(false);
    }
  }

  async function handleDisconnectHardware() {
    setSending(true);
    try {
      await fetch("/api/sensors/latest", { method: "DELETE" });
      await onRefreshHardware();
      onChangeSource("simulated");
      setFeedback("Hardware sensor feed cleared. Reverted to Simulated Demo Mode.");
    } finally {
      setSending(false);
    }
  }

  function handleCopy() {
    navigator.clipboard.writeText(curlSnippet);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="hardware-bridge-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#0B2545]/45 p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-xl rounded-2xl border border-sky-200 bg-white p-6 shadow-2xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-semibold text-sky-700">
              Sensor Ingestion & Source Control
            </p>
            <h2 id="hardware-bridge-title" className="mt-1 font-display text-xl font-bold text-[#0B2545]">
              Hardware Sensor Bridge
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close hardware bridge modal"
            className="min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-xl border border-sky-200 text-slate-600 hover:bg-sky-50 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => onChangeSource("simulated")}
            className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
              sensorSource === "simulated"
                ? "border-sky-500 bg-sky-50"
                : "border-sky-200 bg-[#F7FBFF] hover:border-sky-300"
            }`}
          >
            <div className="text-sm font-bold text-[#0B2545]">Simulated Demo Mode</div>
            <p className="mt-1 text-xs text-slate-600">
              Runs physics-based tank dynamics, diurnal draw, and fault testing.
            </p>
          </button>

          <button
            type="button"
            onClick={() => onChangeSource("hardware")}
            className={`rounded-xl border p-3.5 text-left transition-colors cursor-pointer ${
              sensorSource === "hardware"
                ? "border-emerald-500 bg-emerald-50/70"
                : "border-sky-200 bg-[#F7FBFF] hover:border-sky-300"
            }`}
          >
            <div className="flex items-center justify-between text-sm font-bold text-[#0B2545]">
              <span>Hardware Sensor Feed</span>
              <span className="font-mono text-[11px] text-emerald-700">
                {hardwareStatus.connected ? "Connected" : "Waiting"}
              </span>
            </div>
            <p className="mt-1 text-xs text-slate-600">
              Reads live ultrasonic & flow telemetry pushed to the REST webhook.
            </p>
          </button>
        </div>

        <div className="mt-5 border-t border-sky-100 pt-4 text-xs">
          <div className="flex items-center justify-between text-slate-700">
            <span className="font-semibold">Webhook Endpoint (ESP32 / Raspberry Pi / MQTT Bridge)</span>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 font-semibold text-sky-700 hover:text-sky-600 cursor-pointer"
            >
              {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? "Copied" : "Copy cURL"}</span>
            </button>
          </div>
          <pre className="mt-2 overflow-x-auto rounded-xl border border-sky-100 bg-[#0B2545] p-3 font-mono text-[11px] leading-relaxed text-sky-100">
            {curlSnippet}
          </pre>
        </div>

        <div className="mt-5 border-t border-sky-100 pt-4">
          <div className="text-xs font-semibold text-slate-700">
            Test Hardware Payload Ingestion
          </div>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="hw-level" className="block text-[11px] text-slate-600">
                Sensor Level (%)
              </label>
              <input
                id="hw-level"
                type="number"
                min={0}
                max={100}
                step="0.5"
                value={testLevel}
                onChange={(e) => setTestLevel(Math.max(0, Math.min(100, Number(e.target.value) || 0)))}
                className="mt-1 w-full rounded-xl border border-sky-200 bg-[#F7FBFF] px-3 py-2 font-mono text-xs text-[#0B2545] tabular-nums"
              />
            </div>
            <div>
              <label htmlFor="hw-flow" className="block text-[11px] text-slate-600">
                Outflow Sensor (L/min)
              </label>
              <input
                id="hw-flow"
                type="number"
                min={0}
                max={100}
                step="0.1"
                value={testFlow}
                onChange={(e) => setTestFlow(Math.max(0, Number(e.target.value) || 0))}
                className="mt-1 w-full rounded-xl border border-sky-200 bg-[#F7FBFF] px-3 py-2 font-mono text-xs text-[#0B2545] tabular-nums"
              />
            </div>
          </div>

          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={handleSendSampleHardware}
              disabled={sending}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white hover:from-sky-500 hover:to-cyan-500 disabled:opacity-50 cursor-pointer"
            >
              <Radio className="h-4 w-4" aria-hidden="true" />
              <span>Push Hardware Reading & Switch</span>
            </button>

            {hardwareStatus.reading && (
              <button
                type="button"
                onClick={handleDisconnectHardware}
                disabled={sending}
                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-100 cursor-pointer"
              >
                <Unplug className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear Hardware Stream</span>
              </button>
            )}
          </div>

          {feedback && (
            <p className="mt-3 text-xs font-medium text-sky-700">{feedback}</p>
          )}
        </div>
      </div>
    </div>
  );
}
