import type { HourlyUsagePoint, WeeklyUsagePoint, ForecastPoint } from "../types/tank";

export const DEFAULT_TANK_CAPACITY_LITERS = 2000;

/**
 * Generates realistic 24-hour diurnal consumption & inflow data for demo visualization.
 */
export function buildInitialDailySeries(): HourlyUsagePoint[] {
  const diurnalPattern = [
    18, 14, 12, 11, 14, 28, // 00:00 - 05:00
    68, 112, 95, 62, 48, 44, // 06:00 - 11:00
    54, 46, 38, 40, 52, 76, // 12:00 - 17:00
    108, 118, 86, 64, 42, 24, // 18:00 - 23:00
  ];

  let runningLevel = 78;
  return diurnalPattern.map((consumption, index) => {
    const inflow = index === 7 || index === 19 ? 480 : index === 13 ? 180 : 0;
    runningLevel = Math.max(22, Math.min(92, runningLevel + ((inflow - consumption) / DEFAULT_TANK_CAPACITY_LITERS) * 100));
    return {
      hourLabel: `${String(index).padStart(2, "0")}:00`,
      hourIndex: index,
      consumptionLiters: consumption,
      inflowLiters: inflow,
      tankLevelPercent: Number(runningLevel.toFixed(1)),
    };
  });
}

export function buildInitialWeeklySeries(): WeeklyUsagePoint[] {
  return [
    { dayLabel: "Mon", consumptionLiters: 1180, previousWeekLiters: 1290, rainHarvestedLiters: 210, motorCycles: 2 },
    { dayLabel: "Tue", consumptionLiters: 1120, previousWeekLiters: 1240, rainHarvestedLiters: 160, motorCycles: 2 },
    { dayLabel: "Wed", consumptionLiters: 1310, previousWeekLiters: 1360, rainHarvestedLiters: 420, motorCycles: 1 },
    { dayLabel: "Thu", consumptionLiters: 1090, previousWeekLiters: 1210, rainHarvestedLiters: 140, motorCycles: 2 },
    { dayLabel: "Fri", consumptionLiters: 1240, previousWeekLiters: 1320, rainHarvestedLiters: 90, motorCycles: 2 },
    { dayLabel: "Sat", consumptionLiters: 1420, previousWeekLiters: 1510, rainHarvestedLiters: 310, motorCycles: 3 },
    { dayLabel: "Sun", consumptionLiters: 1290, previousWeekLiters: 1410, rainHarvestedLiters: 260, motorCycles: 2 },
  ];
}

export function getDiurnalOutflowLpm(hour: number): number {
  if (hour >= 6 && hour <= 8) return 2.8;
  if (hour >= 18 && hour <= 20) return 3.1;
  if (hour >= 9 && hour <= 17) return 1.6;
  return 0.45;
}

export function formatDurationHours(hours: number): string {
  if (!Number.isFinite(hours) || hours <= 0) return "0m";
  if (hours > 99) return `${Math.round(hours)}h`;
  const h = Math.floor(hours);
  const m = Math.round((hours - h) * 60);
  if (h === 0) return `${m}m`;
  if (m === 0) return `${h}h`;
  return `${h}h ${m}m`;
}

/**
 * Deterministic hydraulic projection used for instant live UI updates before/between Gemini AI runs.
 */
export function computeDeterministicDepletion(
  levelPercent: number,
  capacityLiters: number,
  outflowLpm: number,
  inflowLpm: number
): {
  hoursToEmptyOrFull: number;
  label: string;
  curve: ForecastPoint[];
} {
  const currentLiters = (levelPercent / 100) * capacityLiters;
  const netLpm = inflowLpm - outflowLpm;

  let label = "Stable";
  let hoursToTarget = 0;

  if (netLpm < -0.05) {
    const drainLph = Math.abs(netLpm) * 60;
    hoursToTarget = currentLiters / drainLph;
    label = `${formatDurationHours(hoursToTarget)} until empty`;
  } else if (netLpm > 0.05) {
    const fillLph = netLpm * 60;
    const remaining = Math.max(0, capacityLiters - currentLiters);
    hoursToTarget = remaining / fillLph;
    label = `Full in ${formatDurationHours(hoursToTarget)}`;
  }

  const curve: ForecastPoint[] = [];
  for (let h = 0; h <= 12; h += 2) {
    const projectedLiters = Math.max(0, Math.min(capacityLiters, currentLiters + netLpm * 60 * h));
    curve.push({
      label: h === 0 ? "Now" : `+${h}h`,
      predictedPercent: Number(((projectedLiters / capacityLiters) * 100).toFixed(1)),
    });
  }

  return {
    hoursToEmptyOrFull: Number(hoursToTarget.toFixed(2)),
    label,
    curve,
  };
}
