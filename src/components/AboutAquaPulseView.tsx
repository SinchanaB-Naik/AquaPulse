import { ArrowRight, Droplets, Layers, Radio, Sparkles } from "lucide-react";
import type { AppView } from "../types/tank";

interface AboutAquaPulseViewProps {
  onNavigate: (view: AppView) => void;
}

export function AboutAquaPulseView({ onNavigate }: AboutAquaPulseViewProps) {
  return (
    <div className="space-y-8">
      <section className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-white via-[#F4FAFF] to-[#E1F5FE] p-8 shadow-sm">
        <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">
          About AquaPulse
        </p>
        <h1 className="mt-2 max-w-3xl font-display text-3xl font-bold tracking-tight text-[#0B2545] sm:text-4xl [text-wrap:balance]">
          Smarter Water Management. Less Waste. Better Living.
        </h1>
        <p className="mt-3 max-w-2xl text-sm leading-relaxed text-slate-700">
          AquaPulse is a smart water tank monitoring and management platform designed so any household can track reserves effortlessly, while giving engineers and technical evaluators transparent access to hydraulic telemetry, automated relay rules, and AI forecasting.
        </p>
        <div className="mt-6 flex flex-wrap gap-3">
          <button
            type="button"
            onClick={() => onNavigate("home")}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm hover:from-sky-500 hover:to-cyan-500 cursor-pointer"
          >
            <span>Return to Household Dashboard</span>
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => onNavigate("expert")}
            className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-sky-200 bg-white px-5 py-2.5 text-sm font-semibold text-[#0B2545] hover:border-sky-400 hover:bg-sky-50 cursor-pointer"
          >
            <span>Open Expert Mode</span>
          </button>
        </div>
      </section>

      {/* Progressive Disclosure Architecture */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-3">
        <div className="rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-sky-50 text-sky-700">
            <Droplets className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-[#0B2545]">
            Level 1 · Household Clarity
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Presents water level, clear tank status, pump state, estimated time remaining, and everyday water-saving tips in friendly language without technical jargon.
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-cyan-50 text-cyan-700">
            <Layers className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-[#0B2545]">
            Level 2 · Explore Water Insights
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Interactive deep-dive modules for daily and weekly analytics, AI depletion forecasting, smart motor automation, leakage detection, rainwater harvesting, and conservation coaching.
          </p>
        </div>

        <div className="rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm">
          <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
            <Radio className="h-5 w-5" aria-hidden="true" />
          </div>
          <h2 className="mt-4 font-display text-lg font-bold text-[#0B2545]">
            Level 3 · Expert & Hardware Ready
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Exposes live hydraulic flow balance, anomaly residuals, raw JSON state payloads, and a real REST webhook for ESP32 or Raspberry Pi ultrasonic and flow sensors.
          </p>
        </div>
      </section>

      <section className="rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm">
        <div className="flex items-start gap-3">
          <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-sky-600" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-bold text-[#0B2545]">
              Simulated Demo vs. Live Hardware Transparency
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-slate-600">
              When physical tank sensors are disconnected, AquaPulse runs a realistic diurnal household simulation and clearly labels readings as Simulated Demo Data. As soon as your microcontroller posts readings to the Hardware Bridge endpoint, the platform switches seamlessly to Live Hardware Telemetry.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}
