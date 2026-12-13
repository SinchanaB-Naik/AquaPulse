import { useState } from "react";
import { Send, Sparkles } from "lucide-react";
import type { AiAssistantResponse } from "../types/tank";

interface AiWaterAssistantProps {
  telemetryContext: Record<string, unknown>;
}

const QUICK_PROMPTS = [
  "Generate a personalized water-saving action plan for today",
  "How can I adjust my pump schedule to save water and electricity?",
  "What simple habits reduce evening water demand without hurting comfort?",
];

export function AiWaterAssistant({ telemetryContext }: AiWaterAssistantProps) {
  const [question, setQuestion] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [response, setResponse] = useState<AiAssistantResponse | null>(null);

  async function askAssistant(promptText: string) {
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/ai/assistant", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: promptText,
          telemetry: telemetryContext,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || "Unable to fetch AI water-saving suggestions.");
      }
      setResponse({
        reply: data.reply || "Recommendations ready.",
        recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
        answeredAt: new Date().toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }),
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to reach AI advisor.");
    } finally {
      setLoading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = question.trim();
    if (!trimmed || loading) return;
    askAssistant(trimmed);
    setQuestion("");
  }

  return (
    <section
      id="advisor"
      aria-label="AI water saving assistant"
      className="rounded-2xl border border-sky-200/80 bg-gradient-to-br from-white via-[#F6FBFF] to-[#E6F7FE] p-6 shadow-sm shadow-sky-900/5"
    >
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-sky-700">
            Personalized Conservation Coach
          </p>
          <h2 className="mt-1 font-display text-2xl font-bold text-[#0B2545]">
            AI Water Saving Assistant
          </h2>
        </div>

        <button
          type="button"
          onClick={() => askAssistant(QUICK_PROMPTS[0])}
          disabled={loading}
          className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-all hover:from-sky-500 hover:to-cyan-500 disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
        >
          <Sparkles className="h-4 w-4" aria-hidden="true" />
          <span>{loading ? "Analyzing Tank..." : "Generate Personalized Plan"}</span>
        </button>
      </div>

      {/* Quick Prompt Buttons */}
      <div className="mt-4 flex flex-wrap gap-2">
        {QUICK_PROMPTS.map((q) => (
          <button
            key={q}
            type="button"
            onClick={() => askAssistant(q)}
            disabled={loading}
            className="min-h-[36px] rounded-xl border border-sky-200 bg-white px-3.5 py-1.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-sky-400 hover:text-sky-800 disabled:opacity-50 cursor-pointer"
          >
            {q}
          </button>
        ))}
      </div>

      {/* Custom Prompt Form */}
      <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-3 sm:flex-row">
        <label htmlFor="assistant-question-input" className="sr-only">
          Ask the AI Water Saving Assistant
        </label>
        <input
          id="assistant-question-input"
          type="text"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          placeholder="Ask about saving water at home, pump timing, leaks, or rainwater..."
          className="min-h-[44px] flex-1 rounded-xl border border-sky-200 bg-white px-4 py-2.5 text-sm text-[#0B2545] placeholder:text-slate-400 focus:border-sky-500 focus:outline-none"
        />
        <button
          type="submit"
          disabled={loading || !question.trim()}
          className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sky-200 bg-sky-600 px-5 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-sky-500 disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Send className="h-4 w-4" aria-hidden="true" />
          <span>Ask Advisor</span>
        </button>
      </form>

      {error && (
        <div
          role="alert"
          className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-800"
        >
          {error}
        </div>
      )}

      {loading && (
        <div className="mt-5 space-y-3 border-t border-sky-100 pt-5" aria-busy="true">
          <div className="h-4 w-3/4 animate-pulse rounded bg-sky-200/60" />
          <div className="h-4 w-1/2 animate-pulse rounded bg-sky-100" />
          <div className="grid grid-cols-1 gap-4 pt-2 md:grid-cols-3">
            <div className="h-24 animate-pulse rounded-xl bg-sky-100/70" />
            <div className="h-24 animate-pulse rounded-xl bg-sky-100/70" />
            <div className="h-24 animate-pulse rounded-xl bg-sky-100/70" />
          </div>
        </div>
      )}

      {!loading && response && (
        <div className="mt-5 border-t border-sky-100 pt-5">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span className="font-semibold text-sky-700">Advisor Assessment</span>
            <span className="font-mono tabular-nums">Updated {response.answeredAt}</span>
          </div>
          <p className="mt-2 text-sm leading-relaxed text-[#0B2545]">{response.reply}</p>

          {response.recommendations.length > 0 && (
            <div className="mt-5 grid grid-cols-1 gap-4 border-t border-sky-100 pt-5 md:grid-cols-3">
              {response.recommendations.map((rec, idx) => (
                <div key={idx} className="rounded-xl border border-sky-100 bg-white p-4 space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#0B2545]">{rec.title}</span>
                    <span
                      className={`font-mono text-[11px] font-semibold ${
                        rec.priority === "High"
                          ? "text-amber-700"
                          : rec.priority === "Medium"
                            ? "text-sky-700"
                            : "text-slate-500"
                      }`}
                    >
                      {rec.priority}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-slate-600">{rec.action}</p>
                  <div className="font-mono text-xs font-semibold text-emerald-700 tabular-nums">
                    Save ~{rec.estimatedDailySavingsLiters} L/day (est.)
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {!loading && !response && !error && (
        <p className="mt-4 text-xs text-slate-600">
          Click <strong className="text-[#0B2545]">Generate Personalized Plan</strong> or ask any question above to get practical recommendations tailored to your tank level and daily usage.
        </p>
      )}
    </section>
  );
}
