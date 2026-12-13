import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Droplets,
  Lightbulb,
  Power,
  ShieldAlert,
} from "lucide-react";
import type { MotorMode, SensorSource, SmartAlert } from "../types/tank";
import { formatDurationHours } from "../utils/tankSimulation";

interface HouseholdDashboardProps {
  levelPercent: number;
  capacityLiters: number;
  lowThreshold: number;
  highThreshold: number;
  motorOn: boolean;
  motorMode: MotorMode;
  inflowRateLpm: number;
  outflowRateLpm: number;
  leakSuspected: boolean;
  overflowTripped: boolean;
  estimatedHours: number;
  dailyUsageLiters: number;
  sensorSource: SensorSource;
  alerts: SmartAlert[];
  onToggleMotor: () => void;
  onAcknowledgeAlert: (id: string) => void;
  onOpenWaterSavingAssistant: () => void;
  onOpenSmartControl: () => void;
}

export function HouseholdDashboard({
  levelPercent,
  capacityLiters,
  lowThreshold,
  highThreshold,
  motorOn,
  motorMode,
  inflowRateLpm,
  outflowRateLpm,
  leakSuspected,
  overflowTripped,
  estimatedHours,
  dailyUsageLiters,
  sensorSource,
  alerts,
  onToggleMotor,
  onAcknowledgeAlert,
  onOpenWaterSavingAssistant,
  onOpenSmartControl,
}: HouseholdDashboardProps) {
  const clamped = Math.max(0, Math.min(100, levelPercent));
  const currentLiters = Math.round((clamped / 100) * capacityLiters);

  // Plain-language Tank Status (Sufficient / Getting Low / Almost Empty / Full)
  const tankStatus: {
    label: "Full" | "Sufficient" | "Getting Low" | "Almost Empty";
    description: string;
    accentClass: string;
    surfaceClass: string;
  } =
    clamped >= 90
      ? {
          label: "Full",
          description: "Your tank is nearly at full capacity and ready for daily household use.",
          accentClass: "text-sky-700",
          surfaceClass: "bg-sky-50 border-sky-200",
        }
      : clamped >= 40
        ? {
            label: "Sufficient",
            description: "Healthy water reserve for normal bathing, kitchen, and laundry routines.",
            accentClass: "text-emerald-700",
            surfaceClass: "bg-emerald-50/70 border-emerald-200",
          }
        : clamped >= 20
          ? {
              label: "Getting Low",
              description: "Reserve is dropping. Consider postponing heavy laundry or garden watering.",
              accentClass: "text-amber-700",
              surfaceClass: "bg-amber-50/80 border-amber-200",
            }
          : {
              label: "Almost Empty",
              description: "Water reserve is critically low. Refill pump needs attention soon.",
              accentClass: "text-rose-700",
              surfaceClass: "bg-rose-50/80 border-rose-200",
            };

  // Plain-language Water Availability sentence (always clearly labeled as estimate)
  const netFlow = inflowRateLpm - outflowRateLpm;
  let availabilityHeadline = "Steady Supply";
  let availabilitySentence =
    "Your tank water level is currently steady based on normal household usage (estimate).";

  if (netFlow > 0.1 && motorOn) {
    availabilityHeadline =
      estimatedHours > 0 ? `Filling (~${formatDurationHours(estimatedHours)} to full)` : "Nearly Full";
    availabilitySentence = `Your pump is actively refilling the tank. At this pace, it will reach full capacity in approximately ${formatDurationHours(estimatedHours)} (estimate).`;
  } else if (estimatedHours > 0) {
    const roundedHrs = Math.max(1, Math.round(estimatedHours));
    availabilityHeadline = `Approx. ${formatDurationHours(estimatedHours)}`;
    availabilitySentence = `Your tank has enough water for approximately ${roundedHrs} ${roundedHrs === 1 ? "hour" : "hours"} at your current household pace (estimate).`;
  }

  // Plain-language Water Saving Insight
  const savingInsight = leakSuspected
    ? {
        headline: "Unusual water drop noticed",
        tip: "Water is draining faster than usual. Check bathroom taps, toilet flush valves, and outdoor pipes for drips.",
      }
    : dailyUsageLiters > 1250
      ? {
          headline: "Usage is slightly above average today",
          tip: "Running full washing machine loads and shortening showers by 2 minutes can save around 90 litres today.",
        }
      : {
          headline: "Great household efficiency today",
          tip: `Today's household use is ${dailyUsageLiters.toLocaleString()} L — reusing rinse water for plants can save another 35 L daily.`,
        };

  // Plain-language Smart Alerts combining live safety conditions & recent notifications
  const activeHouseholdAlerts: {
    id: string;
    title: string;
    detail: string;
    tone: "warning" | "critical" | "info" | "success";
    canAcknowledge?: boolean;
  }[] = [];

  if (clamped <= 20) {
    activeHouseholdAlerts.push({
      id: "hh-low",
      title: "Low Water Notification",
      detail: `Your tank is at ${clamped.toFixed(0)}%. Please turn on the motor or limit heavy water tasks.`,
      tone: "critical",
    });
  }
  if (overflowTripped || clamped >= highThreshold) {
    activeHouseholdAlerts.push({
      id: "hh-overflow",
      title: "Overflow Warning & Protection",
      detail: `Tank reached ${clamped.toFixed(0)}%. AquaPulse switched the pump off automatically to stop overflow.`,
      tone: "warning",
    });
  }
  if (leakSuspected) {
    activeHouseholdAlerts.push({
      id: "hh-leak",
      title: "Unusual Consumption Notification",
      detail: "Water is leaving the tank faster than normal household use. Please check for an open tap or leak.",
      tone: "critical",
    });
  }

  const unack = alerts.filter((a) => !a.acknowledged).slice(0, 2);
  unack.forEach((a) => {
    activeHouseholdAlerts.push({
      id: a.id,
      title: a.title,
      detail: a.message,
      tone: a.severity === "critical" ? "critical" : a.severity === "warning" ? "warning" : "info",
      canAcknowledge: true,
    });
  });

  if (activeHouseholdAlerts.length === 0) {
    activeHouseholdAlerts.push({
      id: "hh-nominal",
      title: "System Status Notification",
      detail:
        sensorSource === "hardware"
          ? "All tank sensors and overflow protection are working normally."
          : "All checks look good — no leaks, no overflow risk, and steady water supply.",
      tone: "success",
    });
  }

  return (
    <section aria-label="Level 1 Smart Household Dashboard" className="space-y-6">
      {/* Section Header */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">
            Level 1 · Household Overview
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#0B2545] sm:text-3xl">
            At-a-Glance Home Water Summary
          </h2>
        </div>
        <p className="text-xs text-slate-500">
          Plain-language status · All time forecasts are estimates
        </p>
      </div>

      {/* Main Grid: Animated Water Level Card (Hero Visual) + 5 Household Cards */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* CARD 1: WATER LEVEL (Animated Tank Visual + Percentage + Litres) */}
        <div className="lg:col-span-5 flex flex-col justify-between rounded-2xl border border-sky-200/80 bg-gradient-to-br from-white via-[#F6FBFF] to-[#E6F6FE] p-6 shadow-sm shadow-sky-900/5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0B2545]">
                Water Level
              </h3>
              <p className="mt-0.5 text-xs text-slate-500">
                Main Household Tank · {sensorSource === "hardware" ? "Live Sensor" : "Demo Data"}
              </p>
            </div>
            <span className="font-mono text-xs font-medium text-sky-700 tabular-nums">
              {capacityLiters.toLocaleString()} L max
            </span>
          </div>

          <div className="my-6 flex flex-col items-center gap-6 sm:flex-row sm:justify-center">
            {/* Animated Tank Cylinder */}
            <div className="relative h-[240px] w-[176px] shrink-0 overflow-hidden rounded-2xl border-2 border-sky-200 bg-white shadow-inner">
              {/* Gentle Scale Ticks */}
              <div className="pointer-events-none absolute inset-y-3 right-2 z-20 flex flex-col justify-between text-right font-mono text-[10px] text-slate-400 tabular-nums">
                <span>100%</span>
                <span>75%</span>
                <span>50%</span>
                <span>25%</span>
                <span>0%</span>
              </div>

              {/* Water Fill */}
              <div
                className="absolute inset-x-0 bottom-0 z-10 transition-all duration-500 ease-out"
                style={{ height: `${clamped}%` }}
              >
                <div className="pointer-events-none absolute -top-4 left-0 h-5 w-[200%] animate-wave-slow opacity-60">
                  <svg viewBox="0 0 1200 48" preserveAspectRatio="none" className="h-full w-full fill-cyan-300">
                    <path d="M0,24 C150,48 300,0 450,24 C600,48 750,0 900,24 C1050,48 1150,12 1200,24 L1200,48 L0,48 Z" />
                  </svg>
                </div>
                <div className="pointer-events-none absolute -top-3 left-0 h-5 w-[200%] animate-wave-fast">
                  <svg viewBox="0 0 1200 48" preserveAspectRatio="none" className="h-full w-full fill-sky-500">
                    <path d="M0,20 C180,0 320,44 500,20 C680,-4 820,42 1000,20 C1100,8 1160,18 1200,20 L1200,48 L0,48 Z" />
                  </svg>
                </div>
                <div className="h-full w-full bg-gradient-to-b from-sky-500 via-sky-600 to-blue-700" />
              </div>

              {/* Center Percentage Readout */}
              <div className="pointer-events-none relative z-30 flex h-full flex-col items-center justify-center">
                <span
                  className={`font-mono text-4xl font-bold tracking-tight tabular-nums ${
                    clamped > 46 ? "text-white drop-shadow" : "text-[#0B2545]"
                  }`}
                >
                  {clamped.toFixed(0)}%
                </span>
                <span
                  className={`mt-1 font-mono text-xs font-semibold tabular-nums ${
                    clamped > 42 ? "text-sky-50" : "text-sky-700"
                  }`}
                >
                  {currentLiters.toLocaleString()} L
                </span>
              </div>
            </div>

            {/* Litres Breakdown */}
            <div className="flex-1 space-y-4 text-center sm:text-left">
              <div>
                <div className="text-xs font-medium text-slate-500">Available Water</div>
                <div className="mt-1 font-mono text-3xl font-bold text-[#0B2545] tabular-nums">
                  {currentLiters.toLocaleString()}{" "}
                  <span className="text-base font-medium text-slate-500">Litres</span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Out of {capacityLiters.toLocaleString()} litres total capacity
                </p>
              </div>

              <div className="border-t border-sky-200/80 pt-3">
                <div className="text-xs font-medium text-slate-500">Auto-Refill Settings</div>
                <p className="mt-0.5 font-mono text-xs font-semibold text-sky-700 tabular-nums">
                  Starts at {lowThreshold}% · Stops at {highThreshold}%
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between border-t border-sky-200/80 pt-3.5 text-xs text-slate-600">
            <span>{motorOn ? "Refilling right now" : "Ready for household use"}</span>
            <button
              type="button"
              onClick={onOpenSmartControl}
              className="inline-flex items-center gap-1 font-semibold text-sky-700 hover:text-sky-600 cursor-pointer whitespace-nowrap"
            >
              <span>Adjust settings</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>

        {/* Right Column: Cards 2, 3, 4, 5, 6 */}
        <div className="lg:col-span-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
          {/* CARD 2: TANK STATUS */}
          <div className={`rounded-2xl border p-5 shadow-sm shadow-sky-900/5 ${tankStatus.surfaceClass}`}>
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#0B2545]">
                Tank Status
              </h3>
              <Droplets className={`h-5 w-5 ${tankStatus.accentClass}`} aria-hidden="true" />
            </div>
            <div className={`mt-3 font-display text-2xl font-bold ${tankStatus.accentClass}`}>
              {tankStatus.label}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-700">
              {tankStatus.description}
            </p>
          </div>

          {/* CARD 3: MOTOR STATUS */}
          <div className="flex flex-col justify-between rounded-2xl border border-sky-200/80 bg-white p-5 shadow-sm shadow-sky-900/5">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#0B2545]">
                  Motor Status
                </h3>
                <Power
                  className={`h-5 w-5 ${motorOn ? "text-emerald-600" : "text-slate-400"}`}
                  aria-hidden="true"
                />
              </div>
              <div className="mt-3 flex items-baseline gap-2.5">
                <span
                  className={`font-display text-2xl font-bold ${
                    motorOn ? "text-emerald-700" : "text-[#0B2545]"
                  }`}
                >
                  {motorOn ? "Motor ON" : "Motor OFF"}
                </span>
                <span className="text-xs text-slate-500">
                  · {motorMode === "auto" ? "Automatic" : "Manual"}
                </span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600">
                {overflowTripped
                  ? "Paused automatically because the tank is full."
                  : motorOn
                    ? "Pump is currently filling your tank."
                    : "Pump is resting and will turn on automatically if water gets low."}
              </p>
            </div>

            <div className="mt-4">
              <button
                type="button"
                onClick={onToggleMotor}
                disabled={overflowTripped && !motorOn}
                className={`inline-flex min-h-[40px] w-full items-center justify-center gap-2 rounded-xl px-4 py-2 text-xs font-semibold transition-all cursor-pointer disabled:cursor-not-allowed disabled:opacity-50 ${
                  motorOn
                    ? "bg-rose-600 text-white hover:bg-rose-500"
                    : "bg-gradient-to-r from-sky-600 to-cyan-600 text-white hover:from-sky-500 hover:to-cyan-500"
                }`}
              >
                <Power className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{motorOn ? "Switch Motor OFF" : "Switch Motor ON"}</span>
              </button>
            </div>
          </div>

          {/* CARD 4: WATER AVAILABILITY */}
          <div className="rounded-2xl border border-sky-200/80 bg-white p-5 shadow-sm shadow-sky-900/5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#0B2545]">
                Water Availability
              </h3>
              <Clock className="h-5 w-5 text-sky-600" aria-hidden="true" />
            </div>
            <div className="mt-3 font-mono text-2xl font-bold text-sky-700 tabular-nums">
              {availabilityHeadline}
            </div>
            <p className="mt-2 text-xs leading-relaxed text-slate-600">
              {availabilitySentence}
            </p>
          </div>

          {/* CARD 5: WATER SAVING INSIGHT */}
          <div className="flex flex-col justify-between rounded-2xl border border-cyan-200 bg-gradient-to-br from-[#F0FAFF] to-[#E0F7FE] p-5 shadow-sm shadow-sky-900/5">
            <div>
              <div className="flex items-center justify-between">
                <h3 className="font-display text-base font-bold text-[#0B2545]">
                  Water Saving Insight
                </h3>
                <Lightbulb className="h-5 w-5 text-cyan-700" aria-hidden="true" />
              </div>
              <div className="mt-3 text-sm font-semibold text-[#0B2545]">
                {savingInsight.headline}
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-700">
                {savingInsight.tip}
              </p>
            </div>

            <button
              type="button"
              onClick={onOpenWaterSavingAssistant}
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-600 cursor-pointer self-start"
            >
              <span>Get personalized water-saving tips</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {/* CARD 6: SMART ALERTS (Spans full 2 columns in right half) */}
          <div className="sm:col-span-2 rounded-2xl border border-sky-200/80 bg-white p-5 shadow-sm shadow-sky-900/5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-base font-bold text-[#0B2545]">
                Smart Alerts
              </h3>
              <span className="font-mono text-xs text-slate-500 tabular-nums">
                {activeHouseholdAlerts.length} active {activeHouseholdAlerts.length === 1 ? "notice" : "notices"}
              </span>
            </div>

            <div className="mt-3 space-y-2.5">
              {activeHouseholdAlerts.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border px-4 py-3 text-xs ${
                    item.tone === "critical"
                      ? "border-rose-200 bg-rose-50 text-rose-950"
                      : item.tone === "warning"
                        ? "border-amber-200 bg-amber-50 text-amber-950"
                        : item.tone === "success"
                          ? "border-emerald-200 bg-emerald-50/70 text-emerald-950"
                          : "border-sky-200 bg-sky-50/70 text-[#0B2545]"
                  }`}
                >
                  <div className="flex items-start gap-2.5">
                    {item.tone === "critical" ? (
                      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
                    ) : item.tone === "warning" ? (
                      <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
                    ) : (
                      <CheckCircle2
                        className={`mt-0.5 h-4 w-4 shrink-0 ${
                          item.tone === "success" ? "text-emerald-600" : "text-sky-600"
                        }`}
                        aria-hidden="true"
                      />
                    )}
                    <div>
                      <div className="font-semibold">{item.title}</div>
                      <p className="mt-0.5 opacity-90">{item.detail}</p>
                    </div>
                  </div>
                  {item.canAcknowledge && (
                    <button
                      type="button"
                      onClick={() => onAcknowledgeAlert(item.id)}
                      className="min-h-[32px] rounded-lg border border-sky-300 bg-white px-3 py-1 text-xs font-medium text-[#0B2545] hover:bg-sky-50 cursor-pointer whitespace-nowrap"
                    >
                      Got it
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
