import type { SessionStep, ViewTab } from "../types/cyra";

interface NavbarProps {
  activeTab: ViewTab;
  onTabChange: (tab: ViewTab) => void;
  sessionStep: SessionStep;
  libraryCount?: number;
}

const STEP_LABELS: Record<SessionStep, string | null> = {
  welcome: null,
  checkin: "1 · Check-in",
  goal: "2 · Intention",
  selection: "3 · Listening",
  reflection: "4 · Reflection",
};

export function Navbar({ activeTab, onTabChange, sessionStep, libraryCount = 0 }: NavbarProps) {
  const stepText = activeTab === "session" ? STEP_LABELS[sessionStep] : null;

  return (
    <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-[#07070C]/75 backdrop-blur-xl">
      <div className="mx-auto flex max-w-5xl items-center justify-between px-5 py-4 sm:px-8">
        <button
          onClick={() => onTabChange("session")}
          className="group flex items-center gap-3 text-left focus:outline-none"
        >
          <div className="relative flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/30 to-indigo-500/20 ring-1 ring-violet-400/35">
            <span className="h-2.5 w-2.5 rounded-full bg-violet-300 shadow-[0_0_12px_rgba(196,181,253,0.9)] transition-transform duration-300 group-hover:scale-110" />
          </div>
          <div>
            <span className="text-sm font-semibold tracking-[0.22em] text-zinc-100">CYRA</span>
            <span className="hidden sm:inline-block ml-2.5 text-xs text-zinc-500">
              Reflective Music Adaptation
            </span>
          </div>
        </button>

        <div className="flex items-center gap-3 sm:gap-5">
          {stepText && (
            <span className="hidden md:inline-flex items-center rounded-full border border-violet-400/20 bg-violet-500/10 px-3 py-1 text-[11px] font-medium text-violet-200">
              {stepText}
            </span>
          )}

          <nav className="flex items-center rounded-full border border-white/[0.07] bg-white/[0.03] p-1">
            {(
              [
                { id: "session", label: "Session" },
                { id: "library", label: libraryCount > 0 ? `Library (${libraryCount})` : "Library" },
                { id: "journal", label: "Journal" },
                { id: "research", label: "Research" },
              ] as const
            ).map((item) => {
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => onTabChange(item.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-medium transition-all duration-200 ${
                    active
                      ? "bg-violet-500/20 text-violet-100 ring-1 ring-violet-400/30 shadow-sm"
                      : "text-zinc-400 hover:text-zinc-200"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>
        </div>
      </div>
    </header>
  );
}

