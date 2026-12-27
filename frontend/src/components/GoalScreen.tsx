import { useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Cpu,
  ExternalLink,
  Library,
  Link2,
  Loader2,
  Music2,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Upload,
  Wind,
  X,
  Zap,
} from "lucide-react";
import type {
  AudioAnalysisResult,
  GoalType,
  LibrarySong,
  ScenarioType,
  YouTubeLinkItem,
  YouTubeLinkStatus,
} from "../types/cyra";
import { validateYouTubeUrlClient } from "../api/client";
import { describeMood } from "./MoodPad";

interface GoalScreenProps {
  valence: number;
  arousal: number;
  goal: GoalType;
  rho: number;
  scenario: ScenarioType;
  loading: boolean;
  analyzingAudio: boolean;
  analyzingYouTube: boolean;
  savingLibraryId: string | null;
  youtubeLinks: YouTubeLinkItem[];
  uploadedTracks: AudioAnalysisResult[];
  librarySongs: LibrarySong[];
  selectedLibraryIds: string[];
  localAudioUrls: Record<string, string>;
  onSelectGoal: (g: GoalType) => void;
  onChangeRho: (r: number) => void;
  onChangeScenario: (s: ScenarioType) => void;
  onAddYouTubeRow: () => void;
  onUpdateYouTubeUrl: (localId: string, url: string) => void;
  onUpdateYouTubeStartSec: (localId: string, startSec: string) => void;
  onRemoveYouTubeRow: (localId: string) => void;
  onAnalyzeYouTubeLinks: () => void;
  onRetryYouTubeLink: (localId: string, forceReanalyze?: boolean) => void;
  onSaveToLibrary: (track: AudioAnalysisResult, overwrite?: boolean) => void;
  onToggleLibrarySong: (songId: string) => void;
  onUploadFiles: (files: FileList) => void;
  onRemoveAnalyzedTrack: (track: AudioAnalysisResult) => void;
  onBack: () => void;
  onSubmit: () => void;
}

const GOALS: Array<{
  id: GoalType;
  title: string;
  subtitle: string;
  detail: string;
  evidenceCue: string;
  icon: typeof Wind;
}> = [
  {
    id: "calm",
    title: "Calm",
    subtitle: "Ease intensity and settle pace",
    detail: "Looks for lower-arousal music to gently reduce activation and create breathing room.",
    evidenceCue: "Strongest empirical signal in our research (63.5% of achievable gain captured).",
    icon: Wind,
  },
  {
    id: "energize",
    title: "Energize",
    subtitle: "Build momentum and alertness",
    detail: "Looks for higher-arousal rhythmic or textural drive to lift sluggish or low energy.",
    evidenceCue: "Reliable audio-based selection (59.9% of achievable gain; significant selective margin).",
    icon: Zap,
  },
  {
    id: "uplift",
    title: "Uplift",
    subtitle: "Shift toward brighter emotional tone",
    detail: "Looks for warmer, higher-valence music to invite a more positive emotional register.",
    evidenceCue: "More subjective: pleasantness varies widely by listener (16.7% of achievable gain).",
    icon: Sun,
  },
];

const RHO_OPTIONS = [
  { value: 0.5, label: "Cautious", desc: "Strictest harm bound (rho = 0.50)" },
  { value: 0.6, label: "Conservative", desc: "Lower risk tolerance (rho = 0.60)" },
  { value: 0.75, label: "Balanced", desc: "Primary research target (rho = 0.75)" },
  { value: 0.9, label: "Permissive", desc: "Higher adaptation rate (rho = 0.90)" },
];

const STATUS_STYLES: Record<
  YouTubeLinkStatus,
  { label: string; badgeClass: string }
> = {
  waiting: {
    label: "Waiting",
    badgeClass: "border-white/10 bg-white/[0.04] text-zinc-400",
  },
  extracting: {
    label: "Extracting audio",
    badgeClass: "border-amber-400/30 bg-amber-500/10 text-amber-200",
  },
  analyzing: {
    label: "Analyzing with MERT",
    badgeClass: "border-violet-400/35 bg-violet-500/15 text-violet-200",
  },
  completed: {
    label: "Completed",
    badgeClass: "border-emerald-400/30 bg-emerald-500/10 text-emerald-200",
  },
  failed: {
    label: "Failed",
    badgeClass: "border-rose-400/30 bg-rose-500/10 text-rose-200",
  },
};

export function GoalScreen({
  valence,
  arousal,
  goal,
  rho,
  scenario,
  loading,
  analyzingAudio,
  analyzingYouTube,
  savingLibraryId,
  youtubeLinks,
  uploadedTracks,
  librarySongs,
  selectedLibraryIds,
  localAudioUrls,
  onSelectGoal,
  onChangeRho,
  onChangeScenario,
  onAddYouTubeRow,
  onUpdateYouTubeUrl,
  onUpdateYouTubeStartSec,
  onRemoveYouTubeRow,
  onAnalyzeYouTubeLinks,
  onRetryYouTubeLink,
  onSaveToLibrary,
  onToggleLibrarySong,
  onUploadFiles,
  onRemoveAnalyzedTrack,
  onBack,
  onSubmit,
}: GoalScreenProps) {
  const [showCalibration, setShowCalibration] = useState(false);
  const [libraryFilter, setLibraryFilter] = useState("");
  const fileInputRef = useRef<HTMLInputElement>(null);

  const completedYouTubeTracks = youtubeLinks
    .map((item) => item.result)
    .filter((r): r is AudioAnalysisResult => r !== null);

  const selectedLibraryTracks: AudioAnalysisResult[] = librarySongs
    .filter((s) => selectedLibraryIds.includes(s.id))
    .map((s) => ({
      id: s.id,
      library_song_id: s.id,
      source_type: "youtube",
      youtube_url: s.youtube_url,
      canonical_url: s.canonical_url ?? undefined,
      video_id: s.video_id ?? undefined,
      duration_sec_full: s.duration_sec_full,
      clip_start_sec: s.clip_start_sec,
      clip_end_sec: s.clip_end_sec,
      clip_duration_sec: s.clip_duration_sec,
      clip_window_label: s.clip_window_label,
      extraction_mode: s.extraction_mode,
      already_in_library: true,
      reused_from_library: true,
      title: s.title,
      artist: s.artist,
      valence: s.predicted_valence,
      arousal: s.predicted_arousal,
      device: s.device ?? "cpu",
      score_source: "mert_ridge_predicted",
    }));

  const allRealTracks: AudioAnalysisResult[] = [];
  const seenIds = new Set<string>();
  for (const t of [...completedYouTubeTracks, ...uploadedTracks, ...selectedLibraryTracks]) {
    const dedupKey = t.video_id ? `yt-${t.video_id}` : t.id;
    if (!seenIds.has(dedupKey)) {
      seenIds.add(dedupKey);
      allRealTracks.push(t);
    }
  }

  const filteredLibrary = librarySongs.filter((s) => {
    const q = libraryFilter.trim().toLowerCase();
    if (!q) return true;
    return s.title.toLowerCase().includes(q) || s.artist.toLowerCase().includes(q);
  });

  const hasPendingYouTube = youtubeLinks.some(
    (item) => item.url.trim().length > 0 && item.status !== "completed"
  );

  const moodLabel = describeMood(valence, arousal);
  const bridgeMessage = (() => {
    if (goal === "energize" && arousal < 0.45) {
      return `You checked in as ${moodLabel.toLowerCase()} with lower energy (${Math.round(arousal * 100)}%). CYRA will evaluate 6 candidate tracks for higher energy alignment and adapt only if the top candidate separates cleanly from the pool.`;
    }
    if (goal === "calm" && arousal > 0.55) {
      return `You checked in with elevated energy (${Math.round(arousal * 100)}%). CYRA will search 6 candidates for lower-arousal music and verify the confidence margin before adapting.`;
    }
    if (goal === "uplift") {
      return `You chose Uplift from a ${moodLabel.toLowerCase()} check-in. Because musical pleasantness is personal, CYRA monitors the confidence margin closely and may abstain if candidates look indistinguishable.`;
    }
    return `From your ${moodLabel.toLowerCase()} check-in, CYRA will evaluate a 6-track candidate pool aligned with ${goal} and apply selective adaptation before recommending.`;
  })();

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="mx-auto max-w-4xl space-y-7 py-4"
    >
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-violet-300/80">
          Choose An Intention
        </p>
        <h2 className="font-serif text-3xl text-zinc-50 sm:text-4xl">
          What would serve this moment?
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
          Select the emotional direction you want to explore. CYRA uses goal-aligned candidate
          scoring and abstains when evidence is too weak.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        {GOALS.map((item) => {
          const Icon = item.icon;
          const active = goal === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectGoal(item.id)}
              className={`group flex flex-col justify-between rounded-3xl p-6 text-left transition-all duration-200 ${
                active
                  ? "border border-violet-400/50 bg-gradient-to-b from-violet-500/20 to-indigo-500/10 shadow-[0_0_40px_-14px_rgba(139,92,246,0.55)]"
                  : "cyra-glass-soft hover:border-white/20 hover:bg-white/[0.05]"
              }`}
            >
              <div>
                <div
                  className={`mb-5 inline-flex h-11 w-11 items-center justify-center rounded-2xl transition-colors ${
                    active
                      ? "bg-violet-400/25 text-violet-200 ring-1 ring-violet-300/40"
                      : "bg-white/[0.05] text-zinc-300 group-hover:text-white"
                  }`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-lg font-semibold text-zinc-50">{item.title}</h3>
                <p className="mt-1 text-xs font-medium text-violet-300/80">{item.subtitle}</p>
                <p className="mt-3 text-sm leading-relaxed text-zinc-400">{item.detail}</p>
              </div>
              <p className="mt-5 border-t border-white/[0.07] pt-3 text-[11px] leading-relaxed text-zinc-500">
                {item.evidenceCue}
              </p>
            </button>
          );
        })}
      </div>

      {/* Bridge narrative connecting check-in & intention */}
      <div className="cyra-glass-soft flex items-start gap-3 rounded-2xl px-5 py-4 text-sm text-zinc-300">
        <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-violet-300" />
        <p className="leading-relaxed">{bridgeMessage}</p>
      </div>

      {/* Live MERT + Ridge Analysis: YouTube Links & Audio Upload */}
      <div className="cyra-glass rounded-3xl p-5 sm:p-6 shadow-card space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <Music2 className="h-4 w-4 text-violet-300" />
              <h3 className="text-sm font-medium text-zinc-100">
                Analyze Songs with MERT-v1-95M + Ridge
              </h3>
              <span className="rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium text-emerald-200">
                Live Model Inference
              </span>
            </div>
            <p className="mt-1 text-xs leading-relaxed text-zinc-400">
              Paste YouTube links (defaults to the centre 30-second segment, matching the MERT
              training pipeline, and deletes temporary audio immediately) or upload local files.
            </p>
          </div>

          <div>
            <input
              ref={fileInputRef}
              type="file"
              multiple
              accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a,.aac"
              className="hidden"
              onChange={(e) => {
                if (e.target.files && e.target.files.length > 0) {
                  onUploadFiles(e.target.files);
                  e.target.value = "";
                }
              }}
            />
            <button
              type="button"
              disabled={analyzingAudio}
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-violet-400/40 hover:text-white disabled:opacity-60"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>{analyzingAudio ? "Analyzing audio..." : "Upload audio file"}</span>
            </button>
          </div>
        </div>

        {/* YouTube Link Input List */}
        <div className="space-y-2.5 rounded-2xl border border-white/[0.07] bg-black/20 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
              <Link2 className="h-3.5 w-3.5 text-violet-300" />
              Analyze songs using YouTube links
            </span>
            <span className="text-[11px] text-zinc-500">
              {completedYouTubeTracks.length} analyzed
            </span>
          </div>

          <div className="space-y-2.5">
            {youtubeLinks.map((item, idx) => {
              const trimmed = item.url.trim();
              const clientErr =
                trimmed.length > 0 && item.status === "waiting"
                  ? validateYouTubeUrlClient(trimmed)
                  : null;
              const statusMeta = STATUS_STYLES[item.status];
              const isBusy = item.status === "extracting" || item.status === "analyzing";

              return (
                <div key={item.localId} className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 sm:flex-nowrap">
                    <input
                      type="url"
                      value={item.url}
                      disabled={isBusy}
                      onChange={(e) => onUpdateYouTubeUrl(item.localId, e.target.value)}
                      placeholder={`https://www.youtube.com/watch?v=... (Song ${idx + 1})`}
                      className="min-w-0 flex-1 rounded-xl border border-white/10 bg-[#0B0B14] px-3.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-600 focus:border-violet-400/50 focus:outline-none disabled:opacity-60"
                    />

                    <input
                      type="number"
                      min={0}
                      step={1}
                      value={item.customStartSec}
                      disabled={isBusy}
                      onChange={(e) => onUpdateYouTubeStartSec(item.localId, e.target.value)}
                      placeholder="Centre 30s"
                      title="Optional start time in seconds (leave blank for centre 30s)"
                      className="w-24 shrink-0 rounded-xl border border-white/10 bg-[#0B0B14] px-2.5 py-2 text-xs text-zinc-100 placeholder:text-zinc-500 focus:border-violet-400/50 focus:outline-none disabled:opacity-60"
                    />

                    {(trimmed.length > 0 || item.status !== "waiting") && (
                      <span
                        className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-2.5 py-1 text-[10px] font-medium ${statusMeta.badgeClass}`}
                      >
                        {isBusy && <Loader2 className="h-3 w-3 animate-spin" />}
                        {item.status === "completed" && <CheckCircle2 className="h-3 w-3" />}
                        {item.status === "failed" && <AlertCircle className="h-3 w-3" />}
                        <span>{statusMeta.label}</span>
                      </span>
                    )}

                    {item.status === "failed" && (
                      <button
                        type="button"
                        disabled={analyzingYouTube}
                        onClick={() => onRetryYouTubeLink(item.localId, false)}
                        className="inline-flex shrink-0 items-center gap-1 rounded-xl border border-amber-400/30 bg-amber-500/10 px-2.5 py-1.5 text-[11px] font-medium text-amber-200 hover:bg-amber-500/20 disabled:opacity-50"
                        title="Retry this link"
                      >
                        <RotateCcw className="h-3 w-3" />
                        <span>Retry</span>
                      </button>
                    )}

                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => onRemoveYouTubeRow(item.localId)}
                      className="shrink-0 rounded-xl border border-white/[0.07] bg-white/[0.03] p-2 text-zinc-400 transition-colors hover:border-white/20 hover:text-zinc-100 disabled:opacity-40"
                      title="Remove link"
                      aria-label="Remove YouTube link"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {(item.error || clientErr) && (
                    <p className="pl-1 text-[11px] text-rose-300">{item.error ?? clientErr}</p>
                  )}

                  {item.result?.already_in_library && (
                    <div className="flex flex-wrap items-center justify-between gap-2 pl-1 text-[11px] text-sky-200/90">
                      <span>
                        {item.result.notice ??
                          "Already saved in your Music Library — reusing saved prediction."}
                      </span>
                      {item.result.reused_from_library && (
                        <button
                          type="button"
                          disabled={analyzingYouTube}
                          onClick={() => onRetryYouTubeLink(item.localId, true)}
                          className="text-violet-300 underline-offset-2 hover:underline disabled:opacity-50"
                        >
                          Re-analyze clip
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-1.5">
            <button
              type="button"
              onClick={onAddYouTubeRow}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.03] px-3.5 py-1.5 text-xs font-medium text-zinc-300 transition-colors hover:border-white/25 hover:text-white"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add another link</span>
            </button>

            <button
              type="button"
              disabled={analyzingYouTube || !hasPendingYouTube}
              onClick={onAnalyzeYouTubeLinks}
              className="inline-flex items-center gap-2 rounded-full border border-violet-400/40 bg-violet-500/20 px-4 py-1.5 text-xs font-medium text-violet-100 transition-colors hover:bg-violet-500/30 disabled:opacity-45"
            >
              {analyzingYouTube && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>{analyzingYouTube ? "Analyzing links..." : "Analyze YouTube links"}</span>
            </button>
          </div>
        </div>

        {/* Reuse Saved Songs from Music Library */}
        {librarySongs.length > 0 && (
          <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-black/20 p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="inline-flex items-center gap-1.5 text-xs font-medium text-zinc-200">
                <Library className="h-3.5 w-3.5 text-violet-300" />
                Reuse from Saved Music Library ({selectedLibraryIds.length} selected)
              </span>
              {librarySongs.length > 4 && (
                <input
                  type="text"
                  value={libraryFilter}
                  onChange={(e) => setLibraryFilter(e.target.value)}
                  placeholder="Filter library..."
                  className="rounded-lg border border-white/10 bg-[#0B0B14] px-2.5 py-1 text-[11px] text-zinc-200 placeholder:text-zinc-600 focus:border-violet-400/50 focus:outline-none"
                />
              )}
            </div>
            <div className="grid gap-2 sm:grid-cols-2">
              {filteredLibrary.map((song) => {
                const checked = selectedLibraryIds.includes(song.id);
                return (
                  <button
                    key={song.id}
                    type="button"
                    onClick={() => onToggleLibrarySong(song.id)}
                    className={`flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                      checked
                        ? "border-violet-400/50 bg-violet-500/15"
                        : "border-white/[0.07] bg-white/[0.02] hover:border-white/15"
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="truncate text-xs font-medium text-zinc-100">{song.title}</div>
                      <div className="mt-0.5 truncate text-[10px] text-zinc-400">
                        {song.artist} · {song.clip_window_label} · V {song.predicted_valence.toFixed(2)}{" "}
                        / A {song.predicted_arousal.toFixed(2)}
                      </div>
                    </div>
                    <span
                      className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                        checked
                          ? "border-violet-300 bg-violet-500/40 text-white"
                          : "border-white/15 bg-black/20 text-transparent"
                      }`}
                    >
                      <Check className="h-3 w-3" />
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* Analyzed Real Candidate Pool */}
        {allRealTracks.length > 0 && (
          <div className="space-y-3 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-medium text-zinc-200">
                Real Candidates Ready for This Session ({allRealTracks.length})
              </span>
              <span className="text-[11px] text-zinc-400">
                {allRealTracks.length < 6
                  ? `${6 - allRealTracks.length} demo track(s) will complete the 6-song pool`
                  : allRealTracks.length === 6
                    ? "Full 6-song live MERT+Ridge evaluation pool"
                    : `Top 6 by Task 3B goal ranking will enter the evaluation pool; ${allRealTracks.length - 6} shown outside`}
              </span>
            </div>

            <div className="grid gap-3 sm:grid-cols-2">
              {allRealTracks.map((track) => {
                const libraryMatch = track.video_id
                  ? librarySongs.find((s) => s.video_id === track.video_id)
                  : undefined;
                const isSavedInLib = Boolean(libraryMatch);
                const needsLibUpdate =
                  Boolean(libraryMatch) &&
                  track.reused_from_library === false &&
                  (Math.abs((libraryMatch?.clip_start_sec ?? 0) - (track.clip_start_sec ?? 0)) > 0.5 ||
                    Math.abs((libraryMatch?.predicted_valence ?? 0) - track.valence) > 0.0005);

                return (
                  <div
                    key={track.id}
                    className="rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.04] p-4 space-y-2.5"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-sm font-medium text-zinc-100">
                            {track.title}
                          </span>
                          <span className="shrink-0 rounded-full border border-sky-400/25 bg-sky-500/10 px-2 py-0.5 text-[10px] font-medium text-sky-200">
                            {track.source_type === "youtube" ? "YouTube" : "Audio File"}
                          </span>
                        </div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-[11px] text-zinc-400">
                          <span className="truncate">{track.artist}</span>
                          <span>·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-300">
                            <Cpu className="h-3 w-3" /> {track.device}
                          </span>
                          {track.youtube_url && (
                            <>
                              <span>·</span>
                              <a
                                href={track.youtube_url}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center gap-0.5 text-violet-300 hover:underline"
                              >
                                <span>YouTube</span>
                                <ExternalLink className="h-2.5 w-2.5" />
                              </a>
                            </>
                          )}
                        </div>
                        {track.clip_window_label && (
                          <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-violet-200/85">
                            <Clock className="h-3 w-3" />
                            <span>
                              Analyzed segment: {track.clip_window_label}
                              {track.extraction_mode === "centre_crop"
                                ? " (centre 30s)"
                                : track.extraction_mode === "explicit_start"
                                  ? " (custom start)"
                                  : ""}
                            </span>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => onRemoveAnalyzedTrack(track)}
                        className="rounded-lg p-1 text-zinc-500 hover:bg-white/[0.06] hover:text-zinc-200"
                        title="Remove from candidate pool"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-xl border border-white/[0.07] bg-black/25 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                          Predicted Valence
                        </div>
                        <div className="mt-1 flex items-baseline justify-between">
                          <span className="font-semibold tabular-nums text-violet-200">
                            {track.valence.toFixed(3)}
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            {Math.round(track.valence * 100)}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-violet-400"
                            style={{ width: `${Math.round(track.valence * 100)}%` }}
                          />
                        </div>
                      </div>
                      <div className="rounded-xl border border-white/[0.07] bg-black/25 px-3 py-2">
                        <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                          Predicted Arousal
                        </div>
                        <div className="mt-1 flex items-baseline justify-between">
                          <span className="font-semibold tabular-nums text-emerald-200">
                            {track.arousal.toFixed(3)}
                          </span>
                          <span className="text-[11px] text-zinc-400">
                            {Math.round(track.arousal * 100)}%
                          </span>
                        </div>
                        <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-white/10">
                          <div
                            className="h-full rounded-full bg-emerald-400"
                            style={{ width: `${Math.round(track.arousal * 100)}%` }}
                          />
                        </div>
                      </div>
                    </div>

                    {track.source_type === "youtube" && track.youtube_url && (
                      <div className="flex items-center justify-between gap-2 pt-0.5">
                        {isSavedInLib && !needsLibUpdate ? (
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium text-emerald-300">
                            <BookmarkCheck className="h-3.5 w-3.5" />
                            <span>Saved in Music Library</span>
                          </span>
                        ) : (
                          <button
                            type="button"
                            disabled={savingLibraryId === track.id}
                            onClick={() => onSaveToLibrary(track, needsLibUpdate)}
                            className="inline-flex items-center gap-1.5 rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1 text-[11px] font-medium text-violet-100 hover:bg-violet-500/25 disabled:opacity-50"
                          >
                            <Bookmark className="h-3 w-3" />
                            <span>
                              {savingLibraryId === track.id
                                ? "Saving..."
                                : needsLibUpdate
                                  ? "Update saved window in Library"
                                  : "Save to Library"}
                            </span>
                          </button>
                        )}
                      </div>
                    )}

                    {localAudioUrls[track.id] && (
                      <audio
                        controls
                        src={localAudioUrls[track.id]}
                        className="h-8 w-full opacity-90"
                      />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Collapsible Selective Adaptation Calibration Controls */}
      <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02]">
        <button
          type="button"
          onClick={() => setShowCalibration((v) => !v)}
          className="flex w-full items-center justify-between px-5 py-3.5 text-left text-xs font-medium text-zinc-400 hover:text-zinc-200"
        >
          <span className="inline-flex items-center gap-2">
            <SlidersHorizontal className="h-3.5 w-3.5 text-violet-300/80" />
            Selective adaptation calibration (risk posture &amp; candidate draw)
          </span>
          <ChevronDown
            className={`h-4 w-4 transition-transform duration-200 ${showCalibration ? "rotate-180" : ""}`}
          />
        </button>

        {showCalibration && (
          <div className="grid gap-6 border-t border-white/[0.06] px-5 py-5 md:grid-cols-2">
            <div>
              <div className="text-xs font-medium text-zinc-200">
                Risk Posture (Conformal Target rho)
              </div>
              <p className="mt-1 text-[11px] text-zinc-500">
                Controls how large the top candidate&apos;s margin must be before CYRA adapts instead
                of abstaining.
              </p>
              <div className="mt-3 grid grid-cols-2 gap-2">
                {RHO_OPTIONS.map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => onChangeRho(opt.value)}
                    className={`rounded-xl border px-3 py-2 text-left transition-all ${
                      rho === opt.value
                        ? "border-violet-400/50 bg-violet-500/15 text-violet-100"
                        : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/15"
                    }`}
                  >
                    <div className="text-xs font-medium">{opt.label}</div>
                    <div className="text-[10px] text-zinc-500">{opt.desc}</div>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <div className="text-xs font-medium text-zinc-200">6-Track Candidate Pool Draw</div>
              <p className="mt-1 text-[11px] text-zinc-500">
                Draw randomly from the demo catalogue, or sample an ambiguous set to see abstention
                in action.
              </p>
              <div className="mt-3 space-y-2">
                {(
                  [
                    {
                      id: "random",
                      label: "Random 6-song draw",
                      desc: "Mirrors the random candidate episode design",
                    },
                    {
                      id: "clear_contrast",
                      label: "Clear-contrast pool",
                      desc: "Wide spread across tracks (usually adapts)",
                    },
                    {
                      id: "ambiguous",
                      label: "Ambiguous borderline pool",
                      desc: "Tightly clustered tracks (triggers abstention)",
                    },
                  ] as const
                ).map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onChangeScenario(item.id)}
                    className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2 text-left transition-all ${
                      scenario === item.id
                        ? "border-violet-400/50 bg-violet-500/15 text-violet-100"
                        : "border-white/[0.07] bg-white/[0.02] text-zinc-400 hover:border-white/15"
                    }`}
                  >
                    <div>
                      <div className="text-xs font-medium">{item.label}</div>
                      <div className="text-[10px] text-zinc-500">{item.desc}</div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-zinc-400 transition-colors hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back</span>
        </button>

        <button
          onClick={onSubmit}
          disabled={loading}
          className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-7 py-3 text-sm font-medium text-white shadow-[0_10px_30px_-8px_rgba(139,92,246,0.6)] transition-all hover:brightness-110 disabled:opacity-60"
        >
          <span>{loading ? "Evaluating candidates..." : "Evaluate 6 candidates"}</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </motion.section>
  );
}

