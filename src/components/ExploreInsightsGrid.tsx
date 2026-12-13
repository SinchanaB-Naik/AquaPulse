import {
  ArrowRight,
  BarChart3,
  Bot,
  CloudRain,
  Clock,
  Power,
  ShieldAlert,
} from "lucide-react";
import type { InsightSection } from "../types/tank";

interface ExploreInsightsGridProps {
  onSelectInsight: (section: InsightSection) => void;
  onSelectSmartControl: () => void;
}

export function ExploreInsightsGrid({
  onSelectInsight,
  onSelectSmartControl,
}: ExploreInsightsGridProps) {
  const cards: {
    id: string;
    title: string;
    description: string;
    metricHint: string;
    icon: typeof BarChart3;
    accentBg: string;
    iconColor: string;
    onClick: () => void;
  }[] = [
    {
      id: "analytics",
      title: "Water Analytics",
      description:
        "Understand how your household uses water across daily hours and weekly patterns.",
      metricHint: "Daily · Weekly · Usage trends",
      icon: BarChart3,
      accentBg: "from-sky-50 to-blue-50",
      iconColor: "text-sky-700",
      onClick: () => onSelectInsight("analytics"),
    },
    {
      id: "prediction",
      title: "AI Usage Prediction",
      description:
        "See an intelligent estimate of when your tank may empty and peak demand windows.",
      metricHint: "12-hour curve · Estimated empty time",
      icon: Clock,
      accentBg: "from-cyan-50 to-sky-50",
      iconColor: "text-cyan-700",
      onClick: () => onSelectInsight("prediction"),
    },
    {
      id: "control",
      title: "Smart Motor & Overflow Guard",
      description:
        "Automate pump start and stop thresholds while preventing accidental tank overflow.",
      metricHint: "Auto ON/OFF · Overflow cutoff",
      icon: Power,
      accentBg: "from-blue-50 to-indigo-50",
      iconColor: "text-blue-700",
      onClick: onSelectSmartControl,
    },
    {
      id: "leakage",
      title: "Leakage & Anomaly Detection",
      description:
        "Spot unusual water-level drops, hidden pipe leaks, and test safety responses early.",
      metricHint: "Valve check · Event history",
      icon: ShieldAlert,
      accentBg: "from-sky-50 to-cyan-50",
      iconColor: "text-sky-700",
      onClick: () => onSelectInsight("leakage"),
    },
    {
      id: "rainwater",
      title: "Rainwater Harvesting Calculator",
      description:
        "Estimate how much clean rainwater your roof can capture and how much water bill it saves.",
      metricHint: "Roof yield · Monthly offset",
      icon: CloudRain,
      accentBg: "from-cyan-50 to-teal-50",
      iconColor: "text-cyan-700",
      onClick: () => onSelectInsight("rainwater"),
    },
    {
      id: "assistant",
      title: "AI Water Saving Assistant",
      description:
        "Ask questions and receive personalized water-saving actions tailored to your tank.",
      metricHint: "Custom tips · Daily litres saved",
      icon: Bot,
      accentBg: "from-blue-50 to-sky-50",
      iconColor: "text-blue-700",
      onClick: () => onSelectInsight("assistant"),
    },
  ];

  return (
    <section aria-label="Level 2 Explore Your Water Insights" className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-sky-600">
            Level 2 · Deep Dive Modules
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#0B2545] sm:text-3xl">
            Explore Your Water Insights
          </h2>
        </div>
        <p className="max-w-md text-xs text-slate-600">
          Choose any module below to inspect detailed charts, smart automation controls, or AI conservation guidance.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-3">
        {cards.map((card) => {
          const Icon = card.icon;
          return (
            <div
              key={card.id}
              onClick={card.onClick}
              role="button"
              tabIndex={0}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  e.preventDefault();
                  card.onClick();
                }
              }}
              className="group flex flex-col justify-between rounded-2xl border border-sky-200/80 bg-white p-6 shadow-sm shadow-sky-900/5 transition-all duration-200 hover:-translate-y-1 hover:border-sky-400/80 hover:shadow-md hover:shadow-sky-900/10 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <div>
                <div
                  className={`inline-flex h-12 w-12 items-center justify-center rounded-xl bg-gradient-to-br ${card.accentBg} border border-sky-100`}
                >
                  <Icon className={`h-6 w-6 ${card.iconColor}`} aria-hidden="true" />
                </div>

                <h3 className="mt-4 font-display text-lg font-bold text-[#0B2545] group-hover:text-sky-700 transition-colors">
                  {card.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-600">
                  {card.description}
                </p>
              </div>

              <div className="mt-5 flex items-center justify-between border-t border-sky-100 pt-4">
                <span className="text-xs text-slate-500">{card.metricHint}</span>
                <span className="inline-flex items-center gap-1.5 rounded-lg bg-sky-50 px-3 py-1.5 text-xs font-semibold text-sky-700 transition-colors group-hover:bg-sky-600 group-hover:text-white whitespace-nowrap shrink-0">
                  <span>Explore</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" aria-hidden="true" />
                </span>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
