import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Cpu, RotateCcw } from "lucide-react";
import { TopBar } from "./components/TopBar";
import { HouseholdDashboard } from "./components/HouseholdDashboard";
import { ExploreInsightsGrid } from "./components/ExploreInsightsGrid";
import { WaterTankVisual } from "./components/WaterTankVisual";
import { AiForecastPanel } from "./components/AiForecastPanel";
import { MotorControlPanel } from "./components/MotorControlPanel";
import { LeakAndOverflowPanel } from "./components/LeakAndOverflowPanel";
import { ConsumptionCharts } from "./components/ConsumptionCharts";
import { RainwaterCalculator } from "./components/RainwaterCalculator";
import { AiWaterAssistant } from "./components/AiWaterAssistant";
import { ExpertModeView } from "./components/ExpertModeView";
import { AboutAquaPulseView } from "./components/AboutAquaPulseView";
import { HardwareBridgeModal } from "./components/HardwareBridgeModal";
import type {
  AiPredictionResult,
  AnomalyLogEntry,
  AppView,
  HardwareBridgeStatus,
  HourlyUsagePoint,
  InsightSection,
  MotorMode,
  SensorSource,
  SmartAlert,
  WeeklyUsagePoint,
} from "./types/tank";
import {
  buildInitialDailySeries,
  buildInitialWeeklySeries,
  computeDeterministicDepletion,
  DEFAULT_TANK_CAPACITY_LITERS,
  getDiurnalOutflowLpm,
} from "./utils/tankSimulation";

function nowTimeStr() {
  return new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
}

const INSIGHT_TABS: { id: InsightSection; label: string; subtitle: string }[] = [
  { id: "analytics", label: "Water Analytics", subtitle: "Daily consumption, weekly usage, and household trends" },
  { id: "prediction", label: "AI Usage Prediction", subtitle: "Estimated tank empty time and 12-hour forecast" },
  { id: "leakage", label: "Leakage & Overflow Guard", subtitle: "Unusual drop detection and automatic overflow cutoff" },
  { id: "rainwater", label: "Rainwater Calculator", subtitle: "Roof catchment yield and municipal water savings" },
  { id: "assistant", label: "AI Water Assistant", subtitle: "Personalized water-saving guidance for your home" },
];

function parseRouteFromLocation(): { view: AppView; insight: InsightSection | null } {
  if (typeof window === "undefined") return { view: "home", insight: null };
  const path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/insights") return { view: "insights", insight: null };
  if (path.startsWith("/insights/")) {
    const slug = path.slice("/insights/".length) as InsightSection;
    if (INSIGHT_TABS.some((t) => t.id === slug)) {
      return { view: "insights", insight: slug };
    }
    return { view: "insights", insight: null };
  }
  if (path === "/control") return { view: "control", insight: null };
  if (path === "/expert") return { view: "expert", insight: null };
  if (path === "/about") return { view: "about", insight: null };
  return { view: "home", insight: null };
}

function buildPathForRoute(view: AppView, insight: InsightSection | null): string {
  if (view === "home") return "/";
  if (view === "insights") return insight ? `/insights/${insight}` : "/insights";
  return `/${view}`;
}

export default function App() {
  const initialRoute = useMemo(() => parseRouteFromLocation(), []);
  const [activeView, setActiveView] = useState<AppView>(initialRoute.view);
  const [activeInsight, setActiveInsight] = useState<InsightSection | null>(initialRoute.insight);

  useEffect(() => {
    const handlePopState = () => {
      const next = parseRouteFromLocation();
      setActiveView(next.view);
      setActiveInsight(next.insight);
    };
    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, []);

  const navigateTo = useCallback((view: AppView, insight: InsightSection | null = null) => {
    setActiveView(view);
    setActiveInsight(insight);
    const nextPath = buildPathForRoute(view, insight);
    if (typeof window !== "undefined" && window.location.pathname !== nextPath) {
      window.history.pushState(null, "", nextPath);
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  const [sensorSource, setSensorSource] = useState<SensorSource>("simulated");
  const [simSpeed, setSimSpeed] = useState<1 | 5 | 20>(5);
  const [hardwareModalOpen, setHardwareModalOpen] = useState(false);
  const [hardwareStatus, setHardwareStatus] = useState<HardwareBridgeStatus>({
    connected: false,
    reading: null,
  });

  // Core Tank & Motor Telemetry
  const [capacityLiters] = useState<number>(DEFAULT_TANK_CAPACITY_LITERS);
  const [levelPercent, setLevelPercent] = useState<number>(68.4);
  const [motorOn, setMotorOn] = useState<boolean>(false);
  const [motorMode, setMotorMode] = useState<MotorMode>("auto");
  const [lowThreshold, setLowThreshold] = useState<number>(25);
  const [highThreshold, setHighThreshold] = useState<number>(92);
  const [dryRunProtection, setDryRunProtection] = useState<boolean>(true);
  const [motorCyclesToday, setMotorCyclesToday] = useState<number>(2);
  const [temperatureC, setTemperatureC] = useState<number>(21.6);

  // Flow & Fault Simulation State
  const [inflowRateLpm, setInflowRateLpm] = useState<number>(0);
  const [outflowRateLpm, setOutflowRateLpm] = useState<number>(1.8);
  const [injectedLeakLpm, setInjectedLeakLpm] = useState<number>(0);
  const [rainBoostLitersRemaining, setRainBoostLitersRemaining] = useState<number>(0);
  const [leakSuspected, setLeakSuspected] = useState<boolean>(false);
  const [overflowTripped, setOverflowTripped] = useState<boolean>(false);

  // Analytics & Logs
  const [dailySeries, setDailySeries] = useState<HourlyUsagePoint[]>(() => buildInitialDailySeries());
  const [weeklySeries, setWeeklySeries] = useState<WeeklyUsagePoint[]>(() => buildInitialWeeklySeries());
  const [alerts, setAlerts] = useState<SmartAlert[]>([
    {
      id: "init-1",
      title: "Automatic Overflow Guard Armed",
      message: "Pump cutoff is set at 92% capacity and continuous leak protection is active.",
      severity: "info",
      category: "sensor",
      timestamp: nowTimeStr(),
      source: "simulated",
      acknowledged: false,
    },
  ]);
  const [anomalyLogs, setAnomalyLogs] = useState<AnomalyLogEntry[]>([]);

  // Gemini AI Forecast State
  const [aiPrediction, setAiPrediction] = useState<AiPredictionResult | null>(null);
  const [aiLoading, setAiLoading] = useState<boolean>(false);
  const [aiError, setAiError] = useState<string | null>(null);

  const leakAlertRaisedRef = useRef(false);
  const overflowAlertRaisedRef = useRef(false);

  const pushAlert = useCallback(
    (
      title: string,
      message: string,
      severity: SmartAlert["severity"],
      category: SmartAlert["category"],
      source: SensorSource
    ) => {
      setAlerts((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          title,
          message,
          severity,
          category,
          timestamp: nowTimeStr(),
          source,
          acknowledged: false,
        },
        ...prev.slice(0, 11),
      ]);
    },
    []
  );

  const pushAnomalyLog = useCallback(
    (
      type: AnomalyLogEntry["type"],
      rateDeltaLpm: number,
      status: AnomalyLogEntry["status"],
      source: SensorSource,
      note: string
    ) => {
      setAnomalyLogs((prev) => [
        {
          id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          timestamp: nowTimeStr(),
          type,
          rateDeltaLpm,
          status,
          source,
          note,
        },
        ...prev.slice(0, 14),
      ]);
    },
    []
  );

  const fetchHardwareReading = useCallback(async () => {
    try {
      const res = await fetch("/api/sensors/latest");
      if (!res.ok) return;
      const data: HardwareBridgeStatus = await res.json();
      setHardwareStatus(data);
    } catch {
      // Ignore transient poll failure
    }
  }, []);

  useEffect(() => {
    fetchHardwareReading();
    if (sensorSource !== "hardware" && !hardwareModalOpen) return;
    const id = setInterval(fetchHardwareReading, 3000);
    return () => clearInterval(id);
  }, [sensorSource, hardwareModalOpen, fetchHardwareReading]);

  useEffect(() => {
    if (sensorSource !== "hardware" || !hardwareStatus.reading) return;
    const r = hardwareStatus.reading;
    setLevelPercent(r.levelPercent);
    setOutflowRateLpm(r.flowRateLpm);
    setInflowRateLpm(r.inflowRateLpm);
    setTemperatureC(r.temperatureC);
    setMotorOn(r.motorOn);

    const baseline = getDiurnalOutflowLpm(new Date().getHours());
    const suspicious = r.flowRateLpm - baseline > 2.8;
    setLeakSuspected(suspicious);
    if (suspicious && !leakAlertRaisedRef.current) {
      leakAlertRaisedRef.current = true;
      pushAlert(
        "Hardware Leak Anomaly Detected",
        `Flow sensor reported ${r.flowRateLpm.toFixed(1)} L/min against ${baseline.toFixed(1)} L/min baseline.`,
        "critical",
        "leak",
        "hardware"
      );
      pushAnomalyLog("Slow Leak", -(r.flowRateLpm - baseline), "Active", "hardware", "Hardware sensor variance");
    }

    if (r.levelPercent >= highThreshold) {
      setOverflowTripped(true);
      if (!overflowAlertRaisedRef.current) {
        overflowAlertRaisedRef.current = true;
        pushAlert(
          "Automatic Overflow Cutoff Triggered",
          `Hardware level reached ${r.levelPercent.toFixed(1)}% (cutoff ${highThreshold}%).`,
          "warning",
          "overflow",
          "hardware"
        );
        pushAnomalyLog("Overflow Cutoff", r.inflowRateLpm, "Active", "hardware", "Cutoff threshold reached");
      }
    } else if (r.levelPercent < highThreshold - 2) {
      setOverflowTripped(false);
      overflowAlertRaisedRef.current = false;
    }
  }, [sensorSource, hardwareStatus, highThreshold, pushAlert, pushAnomalyLog]);

  useEffect(() => {
    if (sensorSource !== "simulated") return;

    const timer = setInterval(() => {
      const hour = new Date().getHours();
      const baseOutflow = getDiurnalOutflowLpm(hour);
      const jitter = (Math.sin(Date.now() / 3200) + 1) * 0.15;
      const totalOutflow = Number((baseOutflow + jitter + injectedLeakLpm).toFixed(2));

      const pumpInflow = motorOn ? 42 : 0;
      const rainChunk = rainBoostLitersRemaining > 0 ? Math.min(rainBoostLitersRemaining, 18) : 0;
      const rainInflowLpm = rainChunk > 0 ? 24 : 0;
      const totalInflow = pumpInflow + rainInflowLpm;

      if (rainChunk > 0) {
        setRainBoostLitersRemaining((prev) => Math.max(0, prev - rainChunk));
      }

      setOutflowRateLpm(totalOutflow);
      setInflowRateLpm(totalInflow);

      if (injectedLeakLpm > 1.5) {
        setLeakSuspected(true);
        if (!leakAlertRaisedRef.current) {
          leakAlertRaisedRef.current = true;
          pushAlert(
            "Unusual Water-Level Drop Detected",
            `Unexplained drain of -${injectedLeakLpm.toFixed(1)} L/min exceeds normal household use. Inspect valves and taps.`,
            "critical",
            "leak",
            "simulated"
          );
          pushAnomalyLog("Pipe Burst", -injectedLeakLpm, "Active", "simulated", "Simulated pipe leak spike");
        }
      } else {
        setLeakSuspected(false);
        leakAlertRaisedRef.current = false;
      }

      const simulatedMinutes = simSpeed * 0.25;
      setLevelPercent((prevLevel) => {
        const prevLiters = (prevLevel / 100) * capacityLiters;
        const deltaLiters = (totalInflow - totalOutflow) * simulatedMinutes;
        const nextLiters = Math.max(0, Math.min(capacityLiters, prevLiters + deltaLiters));
        const nextPct = Number(((nextLiters / capacityLiters) * 100).toFixed(2));

        if (nextPct >= highThreshold) {
          if (motorOn) {
            setMotorOn(false);
          }
          setOverflowTripped(true);
          if (!overflowAlertRaisedRef.current) {
            overflowAlertRaisedRef.current = true;
            pushAlert(
              "Automatic Overflow Prevention Engaged",
              `Tank hit ${nextPct.toFixed(1)}% (cutoff ${highThreshold}%). Pump relay automatically switched OFF.`,
              "warning",
              "overflow",
              "simulated"
            );
            pushAnomalyLog("Overflow Cutoff", totalInflow, "Active", "simulated", "Auto cutoff engaged");
          }
        } else if (nextPct < highThreshold - 3) {
          if (overflowTripped) {
            setOverflowTripped(false);
            overflowAlertRaisedRef.current = false;
          }
        }

        if (motorMode === "auto" && nextPct <= lowThreshold && !motorOn && nextPct < highThreshold) {
          setMotorOn(true);
          setMotorCyclesToday((c) => c + 1);
          pushAlert(
            "Smart Motor Auto-Started",
            `Reserve dropped to ${nextPct.toFixed(1)}% (below ${lowThreshold}% threshold). Filling initiated.`,
            "info",
            "motor",
            "simulated"
          );
        } else if (motorMode === "auto" && nextPct >= highThreshold && motorOn) {
          setMotorOn(false);
        }

        return nextPct;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [
    sensorSource,
    simSpeed,
    motorOn,
    motorMode,
    lowThreshold,
    highThreshold,
    injectedLeakLpm,
    rainBoostLitersRemaining,
    capacityLiters,
    overflowTripped,
    pushAlert,
    pushAnomalyLog,
  ]);

  const liveProjection = useMemo(
    () => computeDeterministicDepletion(levelPercent, capacityLiters, outflowRateLpm, inflowRateLpm),
    [levelPercent, capacityLiters, outflowRateLpm, inflowRateLpm]
  );

  function handleToggleMotor() {
    if (overflowTripped && !motorOn) return;
    const nextState = !motorOn;
    setMotorOn(nextState);
    if (nextState) {
      setMotorCyclesToday((c) => c + 1);
    }
    if (motorMode === "auto") {
      setMotorMode("manual");
    }
  }

  function handleSimulateLeak() {
    setInjectedLeakLpm(5.8);
  }

  function handleSimulateSurge() {
    setLevelPercent(Math.min(99, highThreshold + 1.2));
    setMotorOn(true);
  }

  function handleClearFaults() {
    setInjectedLeakLpm(0);
    setLeakSuspected(false);
    setOverflowTripped(false);
    leakAlertRaisedRef.current = false;
    overflowAlertRaisedRef.current = false;
    if (levelPercent >= highThreshold) {
      setLevelPercent(highThreshold - 6);
    }
    setAnomalyLogs((prev) =>
      prev.map((entry) => (entry.status === "Active" ? { ...entry, status: "Resolved" } : entry))
    );
    setAlerts((prev) => prev.map((a) => ({ ...a, acknowledged: true })));
  }

  function handleAcknowledgeAlert(id: string) {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, acknowledged: true } : a)));
  }

  function handleApplyRainInflow(liters: number) {
    if (sensorSource === "hardware") {
      setSensorSource("simulated");
    }
    setRainBoostLitersRemaining((prev) => prev + liters);
    setWeeklySeries((prev) =>
      prev.map((d, idx) =>
        idx === prev.length - 1
          ? { ...d, rainHarvestedLiters: d.rainHarvestedLiters + liters }
          : d
      )
    );
    pushAlert(
      "Rainwater Harvesting Inflow Added",
      `Routed +${liters} L of filtered catchment runoff into the main reservoir.`,
      "info",
      "sensor",
      "simulated"
    );
  }

  function handleResetSimulation() {
    setSensorSource("simulated");
    setLevelPercent(68.4);
    setMotorOn(false);
    setMotorMode("auto");
    setInjectedLeakLpm(0);
    setRainBoostLitersRemaining(0);
    setLeakSuspected(false);
    setOverflowTripped(false);
    leakAlertRaisedRef.current = false;
    overflowAlertRaisedRef.current = false;
    setDailySeries(buildInitialDailySeries());
    setWeeklySeries(buildInitialWeeklySeries());
  }

  function openInsightModule(section: InsightSection) {
    navigateTo("insights", section);
  }

  async function handleRunAiForecast() {
    setAiLoading(true);
    setAiError(null);
    try {
      const res = await fetch("/api/ai/predict", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          levelPercent,
          capacityLiters,
          currentLiters: (levelPercent / 100) * capacityLiters,
          outflowRateLpm,
          inflowRateLpm,
          motorOn,
          leakSuspected,
          dataSource: sensorSource,
          hourlyUsageHistory: dailySeries.map((d) => ({
            hour: d.hourLabel,
            liters: d.consumptionLiters,
          })),
          currentTimeLabel: nowTimeStr(),
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to generate AI usage prediction.");
      }
      setAiPrediction({
        estimatedEmptyHours: Number(data.estimatedEmptyHours ?? liveProjection.hoursToEmptyOrFull),
        estimatedEmptyTimeLabel: data.estimatedEmptyTimeLabel || liveProjection.label,
        peakDemandWindow: data.peakDemandWindow || "18:00 - 20:30",
        confidenceLevel: data.confidenceLevel || "High",
        summary: data.summary || "Forecast generated from telemetry and diurnal profile.",
        projectedCurve:
          Array.isArray(data.projectedCurve) && data.projectedCurve.length > 0
            ? data.projectedCurve
            : liveProjection.curve,
        updatedAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    } catch (err) {
      setAiError(err instanceof Error ? err.message : "Failed to run AI prediction.");
    } finally {
      setAiLoading(false);
    }
  }

  const currentLiters = Math.round((levelPercent / 100) * capacityLiters);
  const total24hUsage = dailySeries.reduce((sum, p) => sum + p.consumptionLiters, 0);

  const assistantTelemetryContext = {
    dataSource: sensorSource,
    levelPercent: Number(levelPercent.toFixed(1)),
    currentLiters,
    capacityLiters,
    outflowRateLpm,
    inflowRateLpm,
    motorOn,
    motorMode,
    lowThreshold,
    highThreshold,
    leakSuspected,
    overflowTripped,
    total24hUsageLiters: total24hUsage,
    motorCyclesToday,
    estimatedEmptyLabel: aiPrediction?.estimatedEmptyTimeLabel || liveProjection.label,
  };

  return (
    <div className="min-h-screen bg-[#F4F9FE] text-[#0B2545]">
      <TopBar
        activeView={activeView}
        onNavigate={(view) => navigateTo(view, null)}
        onOpenHardwareModal={() => setHardwareModalOpen(true)}
      />

      <main className="mx-auto max-w-[1360px] space-y-12 px-4 py-8 sm:px-6 lg:px-8">
        {/* Hardware Mode Waiting Banner (Global across views if active without payload) */}
        {sensorSource === "hardware" && !hardwareStatus.connected && (
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-xs text-amber-950 shadow-sm">
            <div>
              <span className="font-bold">Hardware Sensor Mode Active — Waiting for Live Reading.</span>{" "}
              <span className="text-amber-900">
                Push sensor data to <code className="font-mono font-semibold">/api/sensors/reading</code> or test a reading in Hardware Bridge.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setHardwareModalOpen(true)}
              className="min-h-[36px] rounded-xl border border-amber-300 bg-white px-3.5 py-1.5 font-semibold text-amber-900 hover:bg-amber-100 whitespace-nowrap shrink-0 cursor-pointer"
            >
              Open Hardware Bridge
            </button>
          </div>
        )}

        {/* HOME VIEW: Hero Intro + Level 1 Household Dashboard + Level 2 Explore Insights + Level 3 Invitation */}
        {activeView === "home" && (
          <>
            {/* Premium Hero Intro Strip */}
            <section className="rounded-3xl border border-sky-200/80 bg-gradient-to-br from-white via-[#F1F9FF] to-[#DFF3FE] p-6 shadow-sm shadow-sky-900/5 sm:p-8">
              <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
                <div className="max-w-2xl">
                  <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-sky-700">
                    <span>
                      {sensorSource === "hardware" ? "Live Hardware Sensor Feed" : "Simulated Demo Mode"}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-600">
                      {sensorSource === "hardware"
                        ? hardwareStatus.connected
                          ? `Device ${hardwareStatus.reading?.deviceId} connected`
                          : "Awaiting device payload"
                        : "Realistic household demo data active"}
                    </span>
                  </div>
                  <h1 className="mt-2.5 font-display text-3xl font-bold tracking-tight text-[#0B2545] sm:text-4xl [text-wrap:balance]">
                    Smarter Water Management. Less Waste. Better Living.
                  </h1>
                  <p className="mt-3 text-sm leading-relaxed text-slate-600 sm:text-base">
                    AquaPulse helps households understand their water usage, monitor tank levels and explore smarter ways to manage water resources.
                  </p>
                </div>

                {/* Telemetry Source & Demo Controls */}
                <div className="flex flex-wrap items-center gap-3">
                  <div
                    role="group"
                    aria-label="Data source switcher"
                    className="flex items-center rounded-xl border border-sky-200 bg-white p-1 shadow-sm"
                  >
                    <button
                      type="button"
                      onClick={() => setSensorSource("simulated")}
                      className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        sensorSource === "simulated"
                          ? "bg-sky-600 text-white"
                          : "text-slate-600 hover:text-[#0B2545]"
                      }`}
                    >
                      Simulated Demo
                    </button>
                    <button
                      type="button"
                      onClick={() => setSensorSource("hardware")}
                      className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        sensorSource === "hardware"
                          ? "bg-emerald-600 text-white"
                          : "text-slate-600 hover:text-[#0B2545]"
                      }`}
                    >
                      Hardware Sensor
                    </button>
                  </div>

                  {sensorSource === "simulated" && (
                    <div
                      role="group"
                      aria-label="Simulation speed"
                      className="flex items-center rounded-xl border border-sky-200 bg-white p-1 shadow-sm"
                    >
                      {([1, 5, 20] as const).map((spd) => (
                        <button
                          key={spd}
                          type="button"
                          onClick={() => setSimSpeed(spd)}
                          className={`min-h-[36px] rounded-lg px-2.5 font-mono text-xs font-semibold transition-colors cursor-pointer ${
                            simSpeed === spd
                              ? "bg-sky-100 text-sky-800"
                              : "text-slate-500 hover:text-[#0B2545]"
                          }`}
                        >
                          {spd}×
                        </button>
                      ))}
                    </div>
                  )}

                  <button
                    type="button"
                    onClick={handleResetSimulation}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-3.5 py-2 text-xs font-semibold text-[#0B2545] shadow-sm transition-colors hover:border-sky-400 hover:bg-sky-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <RotateCcw className="h-3.5 w-3.5 text-sky-600" aria-hidden="true" />
                    <span>Reset Tank</span>
                  </button>
                </div>
              </div>
            </section>

            {/* LEVEL 1 – SMART HOUSEHOLD DASHBOARD */}
            <HouseholdDashboard
              levelPercent={levelPercent}
              capacityLiters={capacityLiters}
              lowThreshold={lowThreshold}
              highThreshold={highThreshold}
              motorOn={motorOn}
              motorMode={motorMode}
              inflowRateLpm={inflowRateLpm}
              outflowRateLpm={outflowRateLpm}
              leakSuspected={leakSuspected}
              overflowTripped={overflowTripped}
              estimatedHours={
                aiPrediction
                  ? aiPrediction.estimatedEmptyHours
                  : liveProjection.hoursToEmptyOrFull
              }
              dailyUsageLiters={total24hUsage}
              sensorSource={sensorSource}
              alerts={alerts}
              onToggleMotor={handleToggleMotor}
              onAcknowledgeAlert={handleAcknowledgeAlert}
              onOpenWaterSavingAssistant={() => openInsightModule("assistant")}
              onOpenSmartControl={() => navigateTo("control")}
            />

            {/* Clean Page Navigation Strip to Level 2 & Level 3 Pages */}
            <section
              aria-label="Explore next pages"
              className="rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm shadow-sky-900/5"
            >
              <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-center">
                <div>
                  <h2 className="font-display text-lg font-bold text-[#0B2545]">
                    Want deeper charts, motor automation, or technical telemetry?
                  </h2>
                  <p className="mt-1 text-sm text-slate-600">
                    Open a dedicated page below to explore analytics, pump settings, rainwater harvesting, or Expert Mode.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    onClick={() => navigateTo("insights", null)}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:from-sky-500 hover:to-cyan-500 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Explore Water Insights</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo("control")}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-sky-200 bg-[#F7FBFF] px-4 py-2 text-sm font-semibold text-[#0B2545] hover:border-sky-400 hover:bg-sky-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <span>Smart Control</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => navigateTo("expert")}
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-sky-200 bg-white px-4 py-2 text-sm font-semibold text-[#0B2545] hover:border-sky-400 hover:bg-sky-50 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <Cpu className="h-4 w-4 text-sky-700" aria-hidden="true" />
                    <span>Expert Mode</span>
                  </button>
                </div>
              </div>
            </section>
          </>
        )}

        {/* LEVEL 2: DEDICATED WATER INSIGHTS HUB PAGE (/insights) */}
        {activeView === "insights" && activeInsight === null && (
          <div className="space-y-6">
            <div>
              <button
                type="button"
                onClick={() => navigateTo("home")}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-600 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Back to Home Dashboard</span>
              </button>
            </div>

            <ExploreInsightsGrid
              onSelectInsight={openInsightModule}
              onSelectSmartControl={() => navigateTo("control")}
            />
          </div>
        )}

        {/* LEVEL 2: DEDICATED INSIGHT DETAIL SUB-PAGES (/insights/:module) */}
        {activeView === "insights" && activeInsight !== null && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                  <button
                    type="button"
                    onClick={() => navigateTo("home")}
                    className="font-semibold text-sky-700 hover:underline cursor-pointer"
                  >
                    Home
                  </button>
                  <span aria-hidden="true">/</span>
                  <button
                    type="button"
                    onClick={() => navigateTo("insights", null)}
                    className="font-semibold text-sky-700 hover:underline cursor-pointer"
                  >
                    Water Insights
                  </button>
                  <span aria-hidden="true">/</span>
                  <span className="font-medium text-[#0B2545]">
                    {INSIGHT_TABS.find((t) => t.id === activeInsight)?.label}
                  </span>
                </div>
                <h1 className="mt-2 font-display text-2xl font-bold text-[#0B2545] sm:text-3xl">
                  {INSIGHT_TABS.find((t) => t.id === activeInsight)?.label}
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  {INSIGHT_TABS.find((t) => t.id === activeInsight)?.subtitle}
                </p>
              </div>

              <button
                type="button"
                onClick={() => navigateTo("insights", null)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-sky-200 bg-white px-4 py-2 text-xs font-semibold text-[#0B2545] shadow-sm hover:border-sky-400 hover:bg-sky-50 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ArrowLeft className="h-3.5 w-3.5 text-sky-700" aria-hidden="true" />
                <span>All Water Insights</span>
              </button>
            </div>

            {activeInsight === "analytics" && (
              <ConsumptionCharts dailySeries={dailySeries} weeklySeries={weeklySeries} />
            )}

            {activeInsight === "prediction" && (
              <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
                <div className="lg:col-span-5 flex">
                  <div className="w-full flex flex-col [&>section]:flex-1">
                    <WaterTankVisual
                      levelPercent={levelPercent}
                      capacityLiters={capacityLiters}
                      lowThreshold={lowThreshold}
                      highThreshold={highThreshold}
                      inflowRateLpm={inflowRateLpm}
                      outflowRateLpm={outflowRateLpm}
                      temperatureC={temperatureC}
                      motorOn={motorOn}
                      leakSuspected={leakSuspected}
                      overflowTripped={overflowTripped}
                      sensorSource={sensorSource}
                    />
                  </div>
                </div>
                <div className="lg:col-span-7 flex">
                  <div className="w-full flex flex-col [&>section]:flex-1">
                    <AiForecastPanel
                      liveLabel={liveProjection.label}
                      liveHours={liveProjection.hoursToEmptyOrFull}
                      liveCurve={liveProjection.curve}
                      aiPrediction={aiPrediction}
                      aiLoading={aiLoading}
                      aiError={aiError}
                      onRunAiForecast={handleRunAiForecast}
                    />
                  </div>
                </div>
              </div>
            )}

            {activeInsight === "leakage" && (
              <LeakAndOverflowPanel
                leakSuspected={leakSuspected}
                overflowTripped={overflowTripped}
                unexplainedDropLpm={injectedLeakLpm || Math.max(0, outflowRateLpm - 1.8)}
                highThreshold={highThreshold}
                levelPercent={levelPercent}
                sensorSource={sensorSource}
                alerts={alerts}
                anomalyLogs={anomalyLogs}
                onSimulateLeak={handleSimulateLeak}
                onSimulateSurge={handleSimulateSurge}
                onClearFaults={handleClearFaults}
                onAcknowledgeAlert={handleAcknowledgeAlert}
              />
            )}

            {activeInsight === "rainwater" && (
              <RainwaterCalculator
                tankCapacityLiters={capacityLiters}
                onApplyRainInflow={handleApplyRainInflow}
              />
            )}

            {activeInsight === "assistant" && (
              <AiWaterAssistant telemetryContext={assistantTelemetryContext} />
            )}
          </div>
        )}

        {/* SMART CONTROL VIEW */}
        {activeView === "control" && (
          <div className="space-y-6">
            <div className="flex flex-wrap items-end justify-between gap-4">
              <div>
                <button
                  type="button"
                  onClick={() => navigateTo("home")}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-700 hover:text-sky-600 cursor-pointer"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Back to Household Dashboard</span>
                </button>
                <h1 className="mt-2 font-display text-2xl font-bold text-[#0B2545] sm:text-3xl">
                  Smart Motor & Overflow Control
                </h1>
                <p className="mt-1 text-sm text-slate-600">
                  Manage automatic refill thresholds, toggle pump power manually, and test overflow and leak safeguards.
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12">
              <div className="lg:col-span-5 flex">
                <div className="w-full flex flex-col [&>section]:flex-1">
                  <WaterTankVisual
                    levelPercent={levelPercent}
                    capacityLiters={capacityLiters}
                    lowThreshold={lowThreshold}
                    highThreshold={highThreshold}
                    inflowRateLpm={inflowRateLpm}
                    outflowRateLpm={outflowRateLpm}
                    temperatureC={temperatureC}
                    motorOn={motorOn}
                    leakSuspected={leakSuspected}
                    overflowTripped={overflowTripped}
                    sensorSource={sensorSource}
                  />
                </div>
              </div>

              <div className="lg:col-span-7 flex">
                <div className="w-full flex flex-col [&>section]:flex-1">
                  <MotorControlPanel
                    motorOn={motorOn}
                    motorMode={motorMode}
                    lowThreshold={lowThreshold}
                    highThreshold={highThreshold}
                    dryRunProtection={dryRunProtection}
                    overflowTripped={overflowTripped}
                    motorCyclesToday={motorCyclesToday}
                    inflowRateLpm={inflowRateLpm}
                    levelPercent={levelPercent}
                    onToggleMotor={handleToggleMotor}
                    onChangeMode={setMotorMode}
                    onChangeLowThreshold={setLowThreshold}
                    onChangeHighThreshold={setHighThreshold}
                    onToggleDryRunProtection={() => setDryRunProtection((p) => !p)}
                  />
                </div>
              </div>
            </div>

            <LeakAndOverflowPanel
              leakSuspected={leakSuspected}
              overflowTripped={overflowTripped}
              unexplainedDropLpm={injectedLeakLpm || Math.max(0, outflowRateLpm - 1.8)}
              highThreshold={highThreshold}
              levelPercent={levelPercent}
              sensorSource={sensorSource}
              alerts={alerts}
              anomalyLogs={anomalyLogs}
              onSimulateLeak={handleSimulateLeak}
              onSimulateSurge={handleSimulateSurge}
              onClearFaults={handleClearFaults}
              onAcknowledgeAlert={handleAcknowledgeAlert}
            />
          </div>
        )}

        {/* LEVEL 3: EXPERT MODE VIEW */}
        {activeView === "expert" && (
          <ExpertModeView
            sensorSource={sensorSource}
            hardwareStatus={hardwareStatus}
            levelPercent={levelPercent}
            capacityLiters={capacityLiters}
            inflowRateLpm={inflowRateLpm}
            outflowRateLpm={outflowRateLpm}
            temperatureC={temperatureC}
            motorOn={motorOn}
            motorMode={motorMode}
            lowThreshold={lowThreshold}
            highThreshold={highThreshold}
            dryRunProtection={dryRunProtection}
            motorCyclesToday={motorCyclesToday}
            leakSuspected={leakSuspected}
            overflowTripped={overflowTripped}
            unexplainedDropLpm={injectedLeakLpm || Math.max(0, outflowRateLpm - 1.8)}
            anomalyLogs={anomalyLogs}
            aiPrediction={aiPrediction}
            onChangeSource={setSensorSource}
            onOpenHardwareModal={() => setHardwareModalOpen(true)}
            onRunAiForecast={handleRunAiForecast}
            aiLoading={aiLoading}
          />
        )}

        {/* ABOUT AQUAPULSE VIEW */}
        {activeView === "about" && <AboutAquaPulseView onNavigate={(view) => navigateTo(view, null)} />}
      </main>

      <footer className="mt-14 border-t border-sky-200/80 bg-white py-6">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center justify-between gap-4 px-4 text-xs text-slate-600 sm:px-6 lg:px-8">
          <span className="font-semibold text-[#0B2545]">
            AquaPulse — Smart Water Tank Monitoring & Management System
          </span>
          <span>
            Active Telemetry Mode: {sensorSource === "hardware" ? "Hardware Sensor Feed" : "Simulated Demo Data"}
          </span>
        </div>
      </footer>

      <HardwareBridgeModal
        open={hardwareModalOpen}
        onClose={() => setHardwareModalOpen(false)}
        sensorSource={sensorSource}
        hardwareStatus={hardwareStatus}
        onChangeSource={setSensorSource}
        onRefreshHardware={fetchHardwareReading}
      />
    </div>
  );
}
