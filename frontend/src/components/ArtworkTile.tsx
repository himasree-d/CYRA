import type { TrackCandidate } from "../types/cyra";

interface ArtworkTileProps {
  palette: [string, string, string];
  motif: TrackCandidate["motif"];
  size?: "sm" | "md" | "lg";
  className?: string;
}

export function ArtworkTile({ palette, motif, size = "lg", className = "" }: ArtworkTileProps) {
  const [c1, c2, c3] = palette;
  const dimClass =
    size === "sm" ? "h-14 w-14 rounded-xl" : size === "md" ? "h-20 w-20 rounded-2xl" : "h-36 w-36 sm:h-44 sm:w-44 rounded-2xl";

  return (
    <div
      className={`relative shrink-0 overflow-hidden ring-1 ring-white/15 shadow-card ${dimClass} ${className}`}
      style={{
        background: `linear-gradient(135deg, ${c1} 0%, ${c2} 58%, ${c1} 100%)`,
      }}
    >
      <svg viewBox="0 0 200 200" className="h-full w-full opacity-90" aria-hidden="true">
        <defs>
          <radialGradient id={`glow-${c2.replace("#", "")}-${motif}`} cx="50%" cy="50%" r="55%">
            <stop offset="0%" stopColor={c3} stopOpacity="0.65" />
            <stop offset="100%" stopColor={c1} stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="200" height="200" fill={`url(#glow-${c2.replace("#", "")}-${motif})`} />

        {motif === "ripples" && (
          <g fill="none" stroke={c3} strokeOpacity="0.48">
            <circle cx="100" cy="100" r="24" strokeWidth="1.5" />
            <circle cx="100" cy="100" r="46" strokeWidth="1.2" />
            <circle cx="100" cy="100" r="70" strokeWidth="0.9" />
            <circle cx="100" cy="100" r="92" strokeWidth="0.6" />
          </g>
        )}

        {motif === "horizon" && (
          <g fill="none" stroke={c3} strokeOpacity="0.5">
            <path d="M0 120 Q100 92 200 120" strokeWidth="1.8" />
            <path d="M0 138 Q100 112 200 138" strokeWidth="1.2" />
            <path d="M0 156 Q100 134 200 156" strokeWidth="0.8" />
            <circle cx="100" cy="72" r="24" fill={c3} fillOpacity="0.22" stroke="none" />
          </g>
        )}

        {motif === "halo" && (
          <g>
            <circle cx="100" cy="100" r="46" fill={c3} fillOpacity="0.16" />
            <circle cx="100" cy="100" r="62" fill="none" stroke={c3} strokeOpacity="0.5" strokeWidth="1.6" />
            <circle cx="100" cy="100" r="18" fill={c3} fillOpacity="0.55" />
          </g>
        )}

        {motif === "orbit" && (
          <g fill="none" stroke={c3} strokeOpacity="0.52">
            <ellipse cx="100" cy="100" rx="76" ry="30" transform="rotate(-24 100 100)" strokeWidth="1.3" />
            <ellipse cx="100" cy="100" rx="76" ry="30" transform="rotate(24 100 100)" strokeWidth="1.1" />
            <circle cx="100" cy="100" r="14" fill={c3} fillOpacity="0.55" stroke="none" />
          </g>
        )}

        {motif === "pulse" && (
          <g stroke={c3} strokeOpacity="0.58" strokeWidth="2" fill="none">
            <path d="M12 100 L54 100 L70 58 L88 144 L108 42 L126 136 L142 100 L188 100" strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}

        {motif === "rays" && (
          <g stroke={c3} strokeOpacity="0.44" strokeWidth="1.4">
            <line x1="100" y1="100" x2="25" y2="25" />
            <line x1="100" y1="100" x2="100" y2="12" />
            <line x1="100" y1="100" x2="175" y2="25" />
            <line x1="100" y1="100" x2="188" y2="100" />
            <line x1="100" y1="100" x2="175" y2="175" />
            <line x1="100" y1="100" x2="25" y2="175" />
            <circle cx="100" cy="100" r="22" fill={c3} fillOpacity="0.32" stroke="none" />
          </g>
        )}

        {motif === "waves" && (
          <g fill="none" stroke={c3} strokeOpacity="0.48" strokeWidth="1.5">
            <path d="M0 78 C50 56, 150 100, 200 78" />
            <path d="M0 102 C50 80, 150 124, 200 102" />
            <path d="M0 126 C50 104, 150 148, 200 126" />
          </g>
        )}

        {motif === "prism" && (
          <g fill="none" stroke={c3} strokeOpacity="0.55" strokeWidth="1.5">
            <polygon points="100,32 162,146 38,146" fill={c3} fillOpacity="0.12" />
            <polygon points="100,58 140,132 60,132" />
          </g>
        )}
      </svg>
      <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/35 via-transparent to-white/10" />
    </div>
  );
}

