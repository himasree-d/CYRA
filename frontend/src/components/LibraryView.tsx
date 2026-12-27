import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight,
  Check,
  Clock,
  Cpu,
  ExternalLink,
  Library,
  Search,
  Trash2,
} from "lucide-react";
import type { LibrarySong } from "../types/cyra";
import { ArtworkTile } from "./ArtworkTile";

interface LibraryViewProps {
  songs: LibrarySong[];
  loading: boolean;
  selectedIds: string[];
  onToggleSelect: (songId: string) => void;
  onClearSelection: () => void;
  onDeleteSong: (songId: string) => Promise<void>;
  onStartSessionWithSelected: () => void;
}

export function LibraryView({
  songs,
  loading,
  selectedIds,
  onToggleSelect,
  onClearSelection,
  onDeleteSong,
  onStartSessionWithSelected,
}: LibraryViewProps) {
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const filtered = songs.filter((s) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    return (
      s.title.toLowerCase().includes(q) ||
      s.artist.toLowerCase().includes(q) ||
      (s.video_id ?? "").toLowerCase().includes(q)
    );
  });

  const handleDelete = async (songId: string) => {
    setDeletingId(songId);
    try {
      await onDeleteSong(songId);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-5xl space-y-7 py-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-violet-300/80">
            Saved Music Library
          </p>
          <h2 className="font-serif text-3xl text-zinc-50 sm:text-4xl">
            Your analyzed songs, ready for any session
          </h2>
          <p className="max-w-2xl text-sm text-zinc-400">
            Songs saved here store only metadata, analyzed time windows, and MERT + Ridge
            predictions in SQLite — never temporary audio clips. Select songs below to include them
            in your next 6-candidate evaluation.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {selectedIds.length > 0 && (
            <button
              type="button"
              onClick={onClearSelection}
              className="rounded-full border border-white/10 bg-white/[0.03] px-4 py-2 text-xs font-medium text-zinc-300 hover:border-white/25 hover:text-white"
            >
              Clear ({selectedIds.length})
            </button>
          )}
          <button
            type="button"
            onClick={onStartSessionWithSelected}
            className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-2.5 text-xs font-medium text-white shadow-[0_8px_24px_-8px_rgba(139,92,246,0.6)] hover:brightness-110"
          >
            <span>
              {selectedIds.length > 0
                ? `Use ${selectedIds.length} candidate${selectedIds.length > 1 ? "s" : ""} in session`
                : "Begin a session"}
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Search & Pool Status */}
      {songs.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-white/[0.02] px-4 py-3">
          <div className="relative min-w-[220px] flex-1 max-w-sm">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-zinc-500" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search saved songs or artists..."
              className="w-full rounded-xl border border-white/10 bg-[#0B0B14] py-2 pl-9 pr-3 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-400/50 focus:outline-none"
            />
          </div>
          <div className="text-xs text-zinc-400">
            {selectedIds.length === 0 ? (
              <span>{songs.length} saved · select songs to reuse as candidates</span>
            ) : selectedIds.length < 6 ? (
              <span className="text-violet-200">
                {selectedIds.length} selected · {6 - selectedIds.length} demo track(s) will complete
                the 6-song pool
              </span>
            ) : selectedIds.length === 6 ? (
              <span className="text-emerald-200">
                6 selected · full live MERT + Ridge candidate pool
              </span>
            ) : (
              <span className="text-violet-200">
                {selectedIds.length} selected · Task 3B ranking forms the 6-song pool
              </span>
            )}
          </div>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-sm text-zinc-400">
          Loading saved music library...
        </div>
      ) : songs.length === 0 ? (
        <div className="cyra-glass rounded-3xl p-12 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/25">
            <Library className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-medium text-zinc-100">Your Music Library is empty</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Analyze a YouTube link inside a CYRA session and click &ldquo;Save to Library&rdquo; to
            preserve its centre-30s MERT + Ridge predictions for future sessions.
          </p>
          <button
            type="button"
            onClick={onStartSessionWithSelected}
            className="mt-6 rounded-full border border-violet-400/35 bg-violet-500/15 px-6 py-2.5 text-xs font-medium text-violet-100 hover:bg-violet-500/25"
          >
            Analyze a song in a session
          </button>
        </div>
      ) : filtered.length === 0 ? (
        <div className="cyra-glass-soft rounded-3xl p-10 text-center text-sm text-zinc-400">
          No saved songs match &ldquo;{search}&rdquo;.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {filtered.map((song) => {
            const isSelected = selectedIds.includes(song.id);
            return (
              <div
                key={song.id}
                className={`rounded-3xl border p-5 transition-all duration-200 space-y-4 ${
                  isSelected
                    ? "border-violet-400/50 bg-gradient-to-b from-violet-500/15 to-indigo-500/5 shadow-[0_0_32px_-14px_rgba(139,92,246,0.5)]"
                    : "cyra-glass-soft hover:border-white/15"
                }`}
              >
                <div className="flex items-start gap-4">
                  <ArtworkTile
                    palette={["#1E1B4B", "#5B21B6", "#38BDF8"]}
                    motif="pulse"
                    size="sm"
                  />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="truncate text-base font-semibold text-zinc-100">
                        {song.title}
                      </h3>
                      <span className="shrink-0 rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-medium text-sky-200">
                        YouTube · MERT
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">{song.artist}</p>
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-zinc-500">
                      <span className="inline-flex items-center gap-1 text-violet-200/85">
                        <Clock className="h-3 w-3" />
                        Analyzed segment: {song.clip_window_label}
                      </span>
                      {song.device && (
                        <span className="inline-flex items-center gap-1 text-emerald-300/85">
                          <Cpu className="h-3 w-3" />
                          {song.device}
                        </span>
                      )}
                      <span>{new Date(song.created_at).toLocaleDateString()}</span>
                    </div>
                  </div>
                </div>

                {/* Predicted Valence & Arousal Bars */}
                <div className="grid grid-cols-2 gap-3 text-xs">
                  <div className="rounded-2xl border border-white/[0.07] bg-black/25 px-3.5 py-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                      Predicted Valence
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="font-semibold tabular-nums text-violet-200">
                        {song.predicted_valence.toFixed(3)}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {Math.round(song.predicted_valence * 100)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-violet-400"
                        style={{ width: `${Math.round(song.predicted_valence * 100)}%` }}
                      />
                    </div>
                  </div>

                  <div className="rounded-2xl border border-white/[0.07] bg-black/25 px-3.5 py-2.5">
                    <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                      Predicted Arousal
                    </div>
                    <div className="mt-1 flex items-baseline justify-between">
                      <span className="font-semibold tabular-nums text-emerald-200">
                        {song.predicted_arousal.toFixed(3)}
                      </span>
                      <span className="text-[11px] text-zinc-400">
                        {Math.round(song.predicted_arousal * 100)}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full bg-emerald-400"
                        style={{ width: `${Math.round(song.predicted_arousal * 100)}%` }}
                      />
                    </div>
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onToggleSelect(song.id)}
                      className={`inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-medium transition-colors ${
                        isSelected
                          ? "bg-violet-500/30 text-violet-100 ring-1 ring-violet-400/50"
                          : "border border-white/10 bg-white/[0.04] text-zinc-200 hover:border-violet-400/40 hover:text-white"
                      }`}
                    >
                      {isSelected && <Check className="h-3.5 w-3.5" />}
                      <span>{isSelected ? "Selected as candidate" : "Select as candidate"}</span>
                    </button>

                    <a
                      href={song.youtube_url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.03] px-3 py-1.5 text-xs text-zinc-300 hover:border-white/25 hover:text-white"
                    >
                      <span>YouTube</span>
                      <ExternalLink className="h-3 w-3" />
                    </a>
                  </div>

                  <button
                    type="button"
                    disabled={deletingId === song.id}
                    onClick={() => void handleDelete(song.id)}
                    className="inline-flex items-center gap-1 rounded-full px-2.5 py-1.5 text-xs text-zinc-500 transition-colors hover:bg-white/[0.05] hover:text-rose-300 disabled:opacity-40"
                    title="Remove from library"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </motion.section>
  );
}
