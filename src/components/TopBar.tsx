import { useState } from "react";
import { Menu, Radio, X } from "lucide-react";
import type { AppView } from "../types/tank";

interface TopBarProps {
  activeView: AppView;
  onNavigate: (view: AppView) => void;
  onOpenHardwareModal: () => void;
}

const NAV_ITEMS: { label: string; view: AppView }[] = [
  { label: "Home", view: "home" },
  { label: "Water Insights", view: "insights" },
  { label: "Smart Control", view: "control" },
  { label: "Expert Mode", view: "expert" },
  { label: "About AquaPulse", view: "about" },
];

export function TopBar({ activeView, onNavigate, onOpenHardwareModal }: TopBarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  function handleSelect(view: AppView) {
    onNavigate(view);
    setMobileOpen(false);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  return (
    <header className="sticky top-0 z-40 border-b border-sky-200/80 bg-white/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-[1360px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6 lg:px-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <button
          type="button"
          onClick={() => handleSelect("home")}
          className="font-display text-xl font-bold tracking-tight text-[#0B2545] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-md"
        >
          AquaPulse
        </button>

        {/* Zone 2: 5 concise single-line nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden lg:flex items-center gap-7 text-sm font-medium"
        >
          {NAV_ITEMS.map((item) => {
            const isActive = activeView === item.view;
            return (
              <button
                key={item.view}
                type="button"
                onClick={() => handleSelect(item.view)}
                className={`whitespace-nowrap shrink-0 pb-0.5 transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 rounded-sm ${
                  isActive
                    ? "text-sky-700 font-semibold underline underline-offset-8 decoration-2 decoration-sky-500"
                    : "text-slate-600 hover:text-sky-700 hover:underline underline-offset-8 decoration-sky-300"
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={onOpenHardwareModal}
            className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-gradient-to-r from-sky-600 to-cyan-600 px-4 py-2 text-sm font-semibold text-white shadow-sm shadow-sky-600/20 transition-all duration-150 hover:from-sky-500 hover:to-cyan-500 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Radio className="h-4 w-4" aria-hidden="true" />
            <span>Hardware Bridge</span>
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-expanded={mobileOpen}
            aria-label={mobileOpen ? "Close navigation menu" : "Open navigation menu"}
            className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-sky-200 bg-white text-[#0B2545] hover:bg-sky-50 lg:hidden focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500 cursor-pointer"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <nav
          aria-label="Mobile navigation"
          className="border-t border-sky-100 bg-white px-4 py-3 lg:hidden"
        >
          <div className="flex flex-col gap-1">
            {NAV_ITEMS.map((item) => {
              const isActive = activeView === item.view;
              return (
                <button
                  key={item.view}
                  type="button"
                  onClick={() => handleSelect(item.view)}
                  className={`min-h-[44px] flex items-center rounded-xl px-3.5 text-left text-sm font-medium cursor-pointer ${
                    isActive
                      ? "bg-sky-50 text-sky-800 font-semibold"
                      : "text-slate-700 hover:bg-sky-50/70 hover:text-sky-700"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>
        </nav>
      )}
    </header>
  );
}
