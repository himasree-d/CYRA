import { useRef, useState } from "react";

interface MoodPadProps {
  valence: number;
  arousal: number;
  onChange: (valence: number, arousal: number) => void;
  title?: string;
}

export function describeMood(valence: number, arousal: number): string {
  if (valence >= 0.58 && arousal >= 0.58) return "Bright & Energized";
  if (valence >= 0.58 && arousal < 0.42) return "Calm & Content";
  if (valence < 0.42 && arousal >= 0.58) return "Restless or Tense";
  if (valence < 0.42 && arousal < 0.42) return "Quiet & Low-Key";
  if (arousal >= 0.62) return "Alert & Activated";
  if (arousal < 0.38) return "Still & Unhurried";
  if (valence >= 0.62) return "Warm & Open";
  if (valence < 0.38) return "Heavy or Subdued";
  return "Balanced & Neutral";
}

export function MoodPad({ valence, arousal, onChange }: MoodPadProps) {
  const padRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);

  const updateFromPointer = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const nextV = Math.min(1, Math.max(0, (clientX - rect.left) / rect.width));
    const nextA = Math.min(1, Math.max(0, 1 - (clientY - rect.top) / rect.height));
    onChange(Number(nextV.toFixed(2)), Number(nextA.toFixed(2)));
  };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.05fr_1fr] lg:items-center">
      {/* 2D Circumplex Pad */}
      <div className="flex flex-col items-center">
        <div
          ref={padRef}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            setDragging(true);
            updateFromPointer(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!dragging) return;
            updateFromPointer(e.clientX, e.clientY);
          }}
          onPointerUp={() => setDragging(false)}
          onPointerCancel={() => setDragging(false)}
          className="relative aspect-square w-full max-w-[300px] cursor-crosshair select-none touch-none overflow-hidden rounded-3xl border border-white/10 bg-[#0C0C16]/90 shadow-inner"
        >
          {/* Ambient dynamic glow at cursor */}
          <div
            className="pointer-events-none absolute h-44 w-44 -translate-x-1/2 -translate-y-1/2 rounded-full blur-2xl transition-all duration-150"
            style={{
              left: `${valence * 100}%`,
              top: `${(1 - arousal) * 100}%`,
              background:
                "radial-gradient(circle, rgba(167,139,250,0.42) 0%, rgba(99,102,241,0.12) 55%, transparent 75%)",
            }}
          />

          {/* Subtle crosshairs */}
          <div className="pointer-events-none absolute inset-x-0 top-1/2 h-px bg-white/[0.08]" />
          <div className="pointer-events-none absolute inset-y-0 left-1/2 w-px bg-white/[0.08]" />

          {/* Quadrant labels */}
          <span className="pointer-events-none absolute left-3.5 top-3 text-[11px] font-medium text-zinc-500">
            Restless / Tense
          </span>
          <span className="pointer-events-none absolute right-3.5 top-3 text-[11px] font-medium text-zinc-500">
            Bright / Energized
          </span>
          <span className="pointer-events-none absolute bottom-3 left-3.5 text-[11px] font-medium text-zinc-500">
            Quiet / Low
          </span>
          <span className="pointer-events-none absolute bottom-3 right-3.5 text-[11px] font-medium text-zinc-500">
            Calm / Warm
          </span>

          {/* Axis cues */}
          <span className="pointer-events-none absolute left-1/2 top-2 -translate-x-1/2 text-[10px] uppercase tracking-widest text-violet-300/60">
            High Energy
          </span>
          <span className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 text-[10px] uppercase tracking-widest text-zinc-500">
            Low Energy
          </span>

          {/* Interactive Handle */}
          <div
            className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
            style={{
              left: `${valence * 100}%`,
              top: `${(1 - arousal) * 100}%`,
            }}
          >
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-violet-400/25 ring-1 ring-violet-300/70 shadow-[0_0_24px_rgba(167,139,250,0.7)]">
              <div className="h-3 w-3 rounded-full bg-violet-100" />
            </div>
          </div>
        </div>
        <p className="mt-3 text-xs text-zinc-500">Click or drag anywhere on the mood space</p>
      </div>

      {/* Synchronized Sliders & Live State Readout */}
      <div className="space-y-6">
        <div className="rounded-2xl border border-white/[0.08] bg-white/[0.03] px-5 py-4">
          <div className="text-[11px] uppercase tracking-[0.18em] text-zinc-400">
            Current Self-Report
          </div>
          <div className="mt-1.5 text-xl font-medium text-violet-100">
            {describeMood(valence, arousal)}
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-zinc-200">Pleasantness</span>
            <span className="tabular-nums text-xs text-violet-300">
              {Math.round(valence * 100)} / 100
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(valence * 100)}
            onChange={(e) => onChange(Number(e.target.value) / 100, arousal)}
            className="cyra-slider w-full"
            aria-label="Pleasantness"
          />
          <div className="flex justify-between text-[11px] text-zinc-500">
            <span>Unpleasant / Heavy</span>
            <span>Neutral</span>
            <span>Pleasant / Warm</span>
          </div>
        </div>

        <div className="space-y-2.5">
          <div className="flex items-center justify-between text-sm">
            <span className="font-medium text-zinc-200">Energy</span>
            <span className="tabular-nums text-xs text-violet-300">
              {Math.round(arousal * 100)} / 100
            </span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={Math.round(arousal * 100)}
            onChange={(e) => onChange(valence, Number(e.target.value) / 100)}
            className="cyra-slider w-full"
            aria-label="Energy"
          />
          <div className="flex justify-between text-[11px] text-zinc-500">
            <span>Still / Subdued</span>
            <span>Steady</span>
            <span>Alert / Activated</span>
          </div>
        </div>
      </div>
    </div>
  );
}

