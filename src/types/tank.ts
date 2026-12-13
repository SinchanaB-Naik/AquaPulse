export type SensorSource = "simulated" | "hardware";

export type MotorMode = "auto" | "manual";

export type AnalyticsRange = "daily" | "weekly";

export type AppView = "home" | "insights" | "control" | "expert" | "about";

export type InsightSection =
  | "analytics"
  | "prediction"
  | "leakage"
  | "rainwater"
  | "assistant";

export type AlertSeverity = "info" | "warning" | "critical";

export interface SmartAlert {
  id: string;
  title: string;
  message: string;
  severity: AlertSeverity;
  category: "overflow" | "leak" | "motor" | "sensor";
  timestamp: string;
  source: SensorSource;
  acknowledged: boolean;
}

export interface HourlyUsagePoint {
  hourLabel: string;
  hourIndex: number;
  consumptionLiters: number;
  inflowLiters: number;
  tankLevelPercent: number;
}

export interface WeeklyUsagePoint {
  dayLabel: string;
  consumptionLiters: number;
  previousWeekLiters: number;
  rainHarvestedLiters: number;
  motorCycles: number;
}

export interface ForecastPoint {
  label: string;
  predictedPercent: number;
}

export interface AiPredictionResult {
  estimatedEmptyHours: number;
  estimatedEmptyTimeLabel: string;
  peakDemandWindow: string;
  confidenceLevel: string;
  summary: string;
  projectedCurve: ForecastPoint[];
  updatedAt: string;
}

export interface AiRecommendation {
  title: string;
  action: string;
  estimatedDailySavingsLiters: number;
  priority: "High" | "Medium" | "Low";
}

export interface AiAssistantResponse {
  reply: string;
  recommendations: AiRecommendation[];
  answeredAt: string;
}

export interface HardwareBridgeStatus {
  connected: boolean;
  stale?: boolean;
  reading: {
    deviceId: string;
    levelPercent: number;
    flowRateLpm: number;
    inflowRateLpm: number;
    temperatureC: number;
    motorOn: boolean;
    receivedAt: string;
  } | null;
}

export interface AnomalyLogEntry {
  id: string;
  timestamp: string;
  type: "Slow Leak" | "Pipe Burst" | "Overflow Cutoff" | "Dry-Run Guard";
  rateDeltaLpm: number;
  status: "Active" | "Resolved";
  source: SensorSource;
  note: string;
}
