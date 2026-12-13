import "dotenv/config";
import express from "express";
import type { Request, Response } from "express";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);
const GEMINI_MODEL = "gemini-4-hydrogen";

interface HardwareSensorReading {
  deviceId: string;
  levelPercent: number;
  flowRateLpm: number;
  inflowRateLpm: number;
  temperatureC: number;
  motorOn: boolean;
  receivedAt: string;
}

let latestHardwareReading: HardwareSensorReading | null = null;

function createGeminiClient(): GoogleGenAI | null {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

function extractGeminiError(err: unknown): { status: number; message: string } {
  const msg = err instanceof Error ? err.message : String(err);
  if (msg.includes("403") || msg.includes("PERMISSION_DENIED") || msg.includes("API_KEY_INVALID")) {
    return {
      status: 403,
      message: "Gemini API key is invalid or unauthorized. Please check Settings > Secrets.",
    };
  }
  if (msg.includes("429") || msg.includes("RESOURCE_EXHAUSTED")) {
    return {
      status: 429,
      message: "Gemini API quota exceeded. Please wait a moment or check your billing quota in Settings > Secrets.",
    };
  }
  return {
    status: 500,
    message: msg || "Failed to reach Gemini AI service.",
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  // Hardware Sensor Bridge Endpoints
  app.get("/api/sensors/latest", (_req: Request, res: Response) => {
    if (!latestHardwareReading) {
      res.json({ connected: false, reading: null });
      return;
    }
    const ageMs = Date.now() - new Date(latestHardwareReading.receivedAt).getTime();
    const isFresh = ageMs < 120_000;
    res.json({
      connected: isFresh,
      stale: !isFresh,
      reading: latestHardwareReading,
    });
  });

  app.post("/api/sensors/reading", (req: Request, res: Response) => {
    const body = req.body ?? {};
    const levelPercent = Number(body.levelPercent);
    if (!Number.isFinite(levelPercent) || levelPercent < 0 || levelPercent > 100) {
      res.status(400).json({ error: "levelPercent must be a finite number between 0 and 100." });
      return;
    }

    const flowRateLpm = Number.isFinite(Number(body.flowRateLpm))
      ? Math.max(0, Math.min(500, Number(body.flowRateLpm)))
      : 0;
    const inflowRateLpm = Number.isFinite(Number(body.inflowRateLpm))
      ? Math.max(0, Math.min(500, Number(body.inflowRateLpm)))
      : 0;
    const temperatureC = Number.isFinite(Number(body.temperatureC))
      ? Math.max(-20, Math.min(80, Number(body.temperatureC)))
      : 21.4;
    const deviceId =
      typeof body.deviceId === "string" && body.deviceId.trim().length > 0
        ? body.deviceId.trim().slice(0, 64)
        : "ESP32-TANK-01";
    const motorOn = Boolean(body.motorOn);

    latestHardwareReading = {
      deviceId,
      levelPercent: Number(levelPercent.toFixed(2)),
      flowRateLpm: Number(flowRateLpm.toFixed(2)),
      inflowRateLpm: Number(inflowRateLpm.toFixed(2)),
      temperatureC: Number(temperatureC.toFixed(1)),
      motorOn,
      receivedAt: new Date().toISOString(),
    };

    res.status(201).json({ ok: true, reading: latestHardwareReading });
  });

  app.delete("/api/sensors/latest", (_req: Request, res: Response) => {
    latestHardwareReading = null;
    res.json({ ok: true });
  });

  // AI Water Usage Prediction Endpoint
  app.post("/api/ai/predict", async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to run AI forecasts.",
      });
      return;
    }

    const {
      levelPercent,
      capacityLiters,
      currentLiters,
      outflowRateLpm,
      inflowRateLpm,
      motorOn,
      leakSuspected,
      dataSource,
      hourlyUsageHistory,
      currentTimeLabel,
    } = req.body ?? {};

    if (!Number.isFinite(Number(levelPercent)) || !Number.isFinite(Number(capacityLiters))) {
      res.status(400).json({ error: "Invalid telemetry payload for prediction." });
      return;
    }

    try {
      const prompt = `Analyze this smart water tank telemetry and forecast water depletion over the next 12 hours.
Telemetry Snapshot:
- Data Source: ${dataSource === "hardware" ? "Hardware Ultrasonic & Flow Sensor" : "Simulated Demo Telemetry"}
- Current Time: ${currentTimeLabel || new Date().toLocaleTimeString()}
- Tank Capacity: ${capacityLiters} L
- Current Water Level: ${Number(levelPercent).toFixed(1)}% (${Math.round(Number(currentLiters))} L)
- Current Outflow Rate: ${Number(outflowRateLpm).toFixed(1)} L/min
- Current Inflow Rate: ${Number(inflowRateLpm).toFixed(1)} L/min
- Fill Motor State: ${motorOn ? "ON" : "OFF"}
- Leak Anomaly Flag: ${leakSuspected ? "SUSPECTED LEAK" : "NOMINAL"}
- Recent 24h Hourly Consumption (Liters/hr): ${JSON.stringify(hourlyUsageHistory ?? [])}

Account for realistic diurnal household demand curves (morning peak 06:00-09:00, midday moderate, evening peak 18:00-21:00, overnight low) plus any active leak or motor filling.`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You are a precision hydraulic telemetry analyst. Return realistic, mathematically consistent predictions grounded in the supplied numbers. Keep summary concise (max 2 sentences).",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              estimatedEmptyHours: {
                type: Type.NUMBER,
                description: "Estimated hours until tank reaches 0% if motor remains OFF, or hours until full if net inflow is positive. Always >= 0.",
              },
              estimatedEmptyTimeLabel: {
                type: Type.STRING,
                description: "Human-readable time label like '14h 20m' or 'Full in 32m' or 'Stable'.",
              },
              peakDemandWindow: {
                type: Type.STRING,
                description: "Upcoming peak consumption window, e.g. '18:00 - 20:30'.",
              },
              confidenceLevel: {
                type: Type.STRING,
                description: "One of High, Moderate, or Low.",
              },
              summary: {
                type: Type.STRING,
                description: "Concise 1-2 sentence explanation of the depletion forecast.",
              },
              projectedCurve: {
                type: Type.ARRAY,
                description: "7 forecast checkpoints at +0h, +2h, +4h, +6h, +8h, +10h, +12h.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    label: { type: Type.STRING },
                    predictedPercent: { type: Type.NUMBER },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  // AI Water Saving Assistant Endpoint
  app.post("/api/ai/assistant", async (req: Request, res: Response) => {
    const ai = createGeminiClient();
    if (!ai) {
      res.status(503).json({
        error: "Gemini API key is not configured. Add GEMINI_API_KEY in Settings > Secrets to use the AI Assistant.",
      });
      return;
    }

    const { question, telemetry } = req.body ?? {};
    const userQuestion =
      typeof question === "string" && question.trim().length > 0
        ? question.trim().slice(0, 800)
        : "Generate a personalized water-saving action plan based on my current tank telemetry.";

    try {
      const prompt = `User Question: ${userQuestion}

Current Tank Telemetry Context:
${JSON.stringify(telemetry ?? {}, null, 2)}

Provide practical, concrete, data-backed water conservation guidance tailored to this specific tank state, thresholds, daily consumption, leak state, and rainwater offset.`;

      const response = await ai.models.generateContent({
        model: GEMINI_MODEL,
        contents: prompt,
        config: {
          systemInstruction:
            "You are an expert residential and commercial water conservation advisor. Be direct, practical, and specific to the user's telemetry numbers. Avoid fluff.",
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              reply: {
                type: Type.STRING,
                description: "Direct personalized response answering the user's question in 2-4 crisp sentences.",
              },
              recommendations: {
                type: Type.ARRAY,
                description: "3 tailored water-saving action items.",
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    action: { type: Type.STRING },
                    estimatedDailySavingsLiters: { type: Type.NUMBER },
                    priority: { type: Type.STRING },
                  },
                },
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text ?? "{}").trim());
      res.json(parsed);
    } catch (err) {
      const { status, message } = extractGeminiError(err);
      res.status(status).json({ error: message });
    }
  });

  if (process.env.NODE_ENV !== "production") {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("/{*path}", (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`AquaPulse server running on http://localhost:${PORT}`);
  });
}

startServer();
