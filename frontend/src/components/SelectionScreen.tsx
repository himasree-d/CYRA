import { useEffect, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  Clock,
  Cpu,
  ExternalLink,
  FlaskConical,
  Pause,
  Play,
  RefreshCw,
  ShieldAlert,
  ShieldCheck,
  Upload,
} from "lucide-react";
import type { LibrarySong, ScenarioType, SelectionEvaluation, TrackCandidate } from "../types/cyra";
import { tonalPreview } from "../utils/synthPreview";
import { ArtworkTile } from "./ArtworkTile";

interface SelectionScreenProps {
  evaluation: SelectionEvaluation;
  activeTrackId: string | null;
  redrawing: boolean;
  analyzingAudio: boolean;
  savingLibraryId: string | null;
  librarySongs: LibrarySong[];
  localAudioUrls: Record<string, string>;
  onSelectTrack: (track: TrackCandidate) => void;
  onRedraw: (scenario: ScenarioType) => void;
  onUploadAndReevaluate: (files: FileList) => void;
  onSaveTrackToLibrary: (track: TrackCandidate) => void;
  onBack: () => void;
  onContinueToReflection: () => void;
}

export function SelectionScreen({
  evaluation,
  activeTrackId,
  redrawing,
  analyzingAudio,
  savingLibraryId,
  librarySongs,
  localAudioUrls,
  onSelectTrack,
  onRedraw,
  onUploadAndReevaluate,
  onSaveTrackToLibrary,
  onBack,
  onContinueToReflection,
}: SelectionScreenProps) {
  const [playingId, setPlayingId] = useState<string | null>(null);
  const [showAllCandidates, setShowAllCandidates] = useState(
    evaluation.decision === "abstain"
  );
  const [showResearchLens, setShowResearchLens] = useState(false);
  const uploadInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setShowAllCandidates(evaluation.decision === "abstain");
    tonalPreview.stop();
    setPlayingId(null);
  }, [evaluation]);

  useEffect(() => {
    return () => {
      tonalPreview.stop();
    };
  }, []);

  const togglePreview = (track: TrackCandidate) => {
    if (playingId === track.id) {
      tonalPreview.stop();
      setPlayingId(null);
    } else {
      tonalPreview.play(track.id, track.synth_preset, () => setPlayingId(null));
      setPlayingId(track.id);
    }
  };

  const featuredTrack =
    evaluation.candidates.find((c) => c.id === activeTrackId) ?? evaluation.selected_track;
  const isOverridden =
    Boolean(featuredTrack) &&
    evaluation.selected_track !== null &&
    featuredTrack?.id !== evaluation.selected_track.id;

  const { margin_mean, threshold_lambda, target_dimension, pool_mean_target } =
    evaluation.selection_math;
  const t4 = evaluation.research_context.task4_at_rho;
  const maxBar = Math.max(margin_mean, threshold_lambda, 0.4);

  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="mx-auto max-w-4xl space-y-6 py-4"
    >
      {/* Header & Honest Demo Mode Banner */}
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-violet-300/80">
            Selective Music Selection · {evaluation.input_state.goal_label}
          </p>
          <h2 className="font-serif text-3xl text-zinc-50 sm:text-4xl">
            {evaluation.decision === "adapt"
              ? "A candidate cleared the threshold."
              : "CYRA held back on this draw."}
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={uploadInputRef}
            type="file"
            multiple
            accept="audio/*,.wav,.mp3,.flac,.ogg,.m4a,.aac"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files.length > 0) {
                onUploadAndReevaluate(e.target.files);
                e.target.value = "";
              }
            }}
          />
          <button
            type="button"
            onClick={() => uploadInputRef.current?.click()}
            disabled={analyzingAudio || redrawing}
            className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/30 bg-emerald-500/10 px-3.5 py-2 text-xs font-medium text-emerald-200 transition-colors hover:bg-emerald-500/20 disabled:opacity-50"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>{analyzingAudio ? "Analyzing audio..." : "Add audio"}</span>
          </button>
          <button
            type="button"
            onClick={() => onRedraw("random")}
            disabled={redrawing}
            className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-2 text-xs font-medium text-zinc-200 transition-colors hover:border-violet-400/35 hover:text-white disabled:opacity-50"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${redrawing ? "animate-spin" : ""}`} />
            <span>Draw 6 new</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onRedraw(evaluation.decision === "adapt" ? "ambiguous" : "clear_contrast")
            }
            disabled={redrawing}
            className="rounded-full border border-violet-400/25 bg-violet-500/10 px-3.5 py-2 text-xs font-medium text-violet-200 transition-colors hover:bg-violet-500/20 disabled:opacity-50"
          >
            {evaluation.decision === "adapt" ? "Test abstention pool" : "Test clear-contrast pool"}
          </button>
        </div>
      </div>

      {/* Mode Banner */}
      <div
        className={`flex items-start gap-2.5 rounded-2xl border px-4 py-3 text-xs ${
          evaluation.mode === "demo_catalogue"
            ? "border-amber-300/15 bg-amber-500/[0.05] text-amber-100/85"
            : "border-emerald-400/20 bg-emerald-500/[0.06] text-emerald-100/90"
        }`}
      >
        {evaluation.mode === "demo_catalogue" ? (
          <FlaskConical className="mt-0.5 h-4 w-4 shrink-0 text-amber-300/80" />
        ) : (
          <Cpu className="mt-0.5 h-4 w-4 shrink-0 text-emerald-300" />
        )}
        <span>
          <strong className="font-medium">
            {evaluation.mode === "live_mert_ridge"
              ? "Live MERT-v1-95M + Ridge Mode:"
              : evaluation.mode === "hybrid_mert_and_demo"
                ? "Live MERT + Hybrid Pool:"
                : "Demo Catalogue Mode:"}
          </strong>{" "}
          {evaluation.mode_notice}
        </span>
      </div>

      {/* Decision Hero Card: ADAPT or ABSTAIN */}
      {featuredTrack ? (
        <div className="cyra-glass relative overflow-hidden rounded-3xl p-6 sm:p-8 shadow-card">
          <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-xs font-medium text-emerald-200">
                <ShieldCheck className="h-3.5 w-3.5" />
                {isOverridden ? "Manual Candidate Choice" : "Adapted · Margin Cleared Threshold"}
              </span>
              {featuredTrack.score_source === "mert_ridge_predicted" && (
                <span className="inline-flex items-center gap-1 rounded-full border border-violet-400/35 bg-violet-500/15 px-3 py-1 text-xs font-medium text-violet-200">
                  <Cpu className="h-3 w-3" />{" "}
                  {featuredTrack.source_type === "youtube"
                    ? "YouTube · MERT-v1-95M + Ridge (DEAM)"
                    : "Audio File · MERT-v1-95M + Ridge (DEAM)"}
                </span>
              )}
            </div>
            <span className="text-xs text-zinc-400">
              Rank #{featuredTrack.candidate_rank} of 6 ·{" "}
              {featuredTrack.score_source === "mert_ridge_predicted" ? "Predicted" : "Demo"}{" "}
              {target_dimension}{" "}
              <strong className="text-zinc-200">{featuredTrack.target_score.toFixed(3)}</strong>
            </span>
          </div>

          <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
            <ArtworkTile palette={featuredTrack.palette} motif={featuredTrack.motif} size="lg" />

            <div className="min-w-0 flex-1 space-y-3">
              <div>
                <h3 className="text-2xl font-semibold tracking-tight text-white sm:text-3xl">
                  {featuredTrack.title}
                </h3>
                <p className="mt-1 text-sm text-violet-200/90">
                  {featuredTrack.artist}{" "}
                  <span className="text-zinc-500">
                    · {featuredTrack.album} ({featuredTrack.year}) · {featuredTrack.duration}
                  </span>
                </p>
              </div>

              <p className="text-sm leading-relaxed text-zinc-300">
                {featuredTrack.musical_character}
              </p>

              {/* Emotion & alignment pills */}
              <div className="flex flex-wrap gap-2 pt-1">
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-zinc-300">
                  {featuredTrack.score_source === "mert_ridge_predicted"
                    ? "Predicted Valence"
                    : "Demo Pleasantness"}
                  : {(featuredTrack.predicted_valence ?? featuredTrack.demo_valence).toFixed(3)} (
                  {Math.round((featuredTrack.predicted_valence ?? featuredTrack.demo_valence) * 100)}
                  %)
                </span>
                <span className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1 text-[11px] text-zinc-300">
                  {featuredTrack.score_source === "mert_ridge_predicted"
                    ? "Predicted Arousal"
                    : "Demo Energy"}
                  : {(featuredTrack.predicted_arousal ?? featuredTrack.demo_arousal).toFixed(3)} (
                  {Math.round((featuredTrack.predicted_arousal ?? featuredTrack.demo_arousal) * 100)}
                  %)
                </span>
                <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-3 py-1 text-[11px] text-violet-200">
                  Goal Alignment: {Math.round(featuredTrack.goal_alignment_score * 100)}%
                </span>
                {featuredTrack.clip_window_label && (
                  <span className="inline-flex items-center gap-1 rounded-full border border-sky-400/25 bg-sky-500/10 px-3 py-1 text-[11px] text-sky-200">
                    <Clock className="h-3 w-3" />
                    Analyzed segment: {featuredTrack.clip_window_label}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Explanation of selection */}
          <div className="mt-6 rounded-2xl border border-white/[0.07] bg-white/[0.03] px-4 py-3.5 text-xs leading-relaxed text-zinc-300">
            <span className="font-medium text-violet-200">Why selected: </span>
            {isOverridden
              ? `You chose to explore '${featuredTrack.title}' (rank #${featuredTrack.candidate_rank} of 6; ${featuredTrack.score_source === "mert_ridge_predicted" ? "predicted" : "demo"} ${target_dimension} ${featuredTrack.target_score.toFixed(3)} vs. pool average ${pool_mean_target.toFixed(3)}).`
              : evaluation.rationale}
          </div>

          {/* Listening actions */}
          <div className="mt-6 flex flex-wrap items-center gap-3">
            {featuredTrack.youtube_url ? (
              <>
                <a
                  href={featuredTrack.youtube_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500/30 to-indigo-500/30 px-5 py-2.5 text-xs font-medium text-white ring-1 ring-violet-400/45 transition-all hover:brightness-110"
                >
                  <span>Listen to full song on YouTube</span>
                  <ExternalLink className="h-3.5 w-3.5 text-violet-200" />
                </a>
                {librarySongs.some((s) => s.video_id === featuredTrack.video_id) ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-4 py-2 text-xs font-medium text-emerald-200">
                    <BookmarkCheck className="h-3.5 w-3.5" />
                    <span>Saved in Library</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={savingLibraryId === featuredTrack.id}
                    onClick={() => onSaveTrackToLibrary(featuredTrack)}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2 text-xs font-medium text-zinc-200 hover:border-violet-400/40 hover:text-white disabled:opacity-50"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    <span>
                      {savingLibraryId === featuredTrack.id ? "Saving..." : "Save to Library"}
                    </span>
                  </button>
                )}
              </>
            ) : localAudioUrls[featuredTrack.id] ? (
              <div className="flex w-full flex-col gap-2 rounded-2xl border border-emerald-400/20 bg-black/25 p-3 sm:flex-row sm:items-center sm:justify-between">
                <span className="text-xs font-medium text-emerald-200">
                  Uploaded Audio Playback
                </span>
                <audio
                  controls
                  src={localAudioUrls[featuredTrack.id]}
                  className="h-9 w-full sm:max-w-md"
                />
              </div>
            ) : (
              <button
                type="button"
                onClick={() => togglePreview(featuredTrack)}
                className="inline-flex items-center gap-2 rounded-full bg-violet-500/25 px-4 py-2.5 text-xs font-medium text-violet-100 ring-1 ring-violet-400/40 transition-all hover:bg-violet-500/35"
              >
                {playingId === featuredTrack.id ? (
                  <>
                    <Pause className="h-3.5 w-3.5" />
                    <span>Stop tonal preview</span>
                  </>
                ) : (
                  <>
                    <Play className="h-3.5 w-3.5" />
                    <span>Play tonal preview (Web Audio)</span>
                  </>
                )}
              </button>
            )}

            {featuredTrack.spotify_url && (
              <a
                href={featuredTrack.spotify_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
              >
                <span>Listen on Spotify</span>
                <ExternalLink className="h-3 w-3 text-zinc-400" />
              </a>
            )}

            {featuredTrack.youtube_music_url && (
              <a
                href={featuredTrack.youtube_music_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
              >
                <span>YouTube Music</span>
                <ExternalLink className="h-3 w-3 text-zinc-400" />
              </a>
            )}

            {featuredTrack.apple_music_url && (
              <a
                href={featuredTrack.apple_music_url}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-zinc-200 transition-colors hover:border-white/25 hover:text-white"
              >
                <span>Apple Music</span>
                <ExternalLink className="h-3 w-3 text-zinc-400" />
              </a>
            )}
          </div>
        </div>
      ) : (
        /* ABSTENTION CARD */
        <div className="cyra-glass rounded-3xl p-6 sm:p-8 shadow-card">
          <div className="mb-4 inline-flex items-center gap-2 rounded-full border border-indigo-400/30 bg-indigo-500/15 px-3.5 py-1 text-xs font-medium text-indigo-200">
            <ShieldAlert className="h-3.5 w-3.5" />
            Abstained · Selective Adaptation Fallback
          </div>

          <h3 className="text-xl font-semibold text-zinc-50 sm:text-2xl">
            No track stood out clearly enough to recommend.
          </h3>
          <p className="mt-3 text-sm leading-relaxed text-zinc-300">{evaluation.rationale}</p>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
              <div className="text-[11px] text-zinc-500">Top Candidate Margin</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-zinc-100">
                +{margin_mean.toFixed(3)}
              </div>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
              <div className="text-[11px] text-zinc-500">Required Threshold (lambda)</div>
              <div className="mt-1 text-lg font-semibold tabular-nums text-violet-300">
                {threshold_lambda.toFixed(3)}
              </div>
            </div>
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-4">
              <div className="text-[11px] text-zinc-500">Fallback Policy</div>
              <div className="mt-1 text-sm font-medium text-zinc-200">No intervention</div>
            </div>
          </div>

          <p className="mt-5 text-xs text-zinc-400">
            You can draw a fresh 6-track candidate pool, inspect and choose a track manually below,
            or reflect on resting in silence.
          </p>
        </div>
      )}

      {/* Expandable: All 6 Candidates */}
      <div className="rounded-3xl border border-white/[0.07] bg-white/[0.02]">
        <button
          type="button"
          onClick={() => setShowAllCandidates((v) => !v)}
          className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-medium text-zinc-200 hover:text-white"
        >
          <span>Inspect all 6 candidates in this draw (or choose another)</span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-400 transition-transform ${showAllCandidates ? "rotate-180" : ""}`}
          />
        </button>

        {showAllCandidates && (
          <div className="grid gap-3 border-t border-white/[0.06] p-5 sm:grid-cols-2">
            {evaluation.candidates.map((track) => {
              const selected = featuredTrack?.id === track.id;
              return (
                <div
                  key={track.id}
                  className={`flex items-center gap-3.5 rounded-2xl border p-3.5 transition-all ${
                    selected
                      ? "border-violet-400/50 bg-violet-500/15"
                      : "border-white/[0.07] bg-white/[0.02] hover:border-white/15"
                  }`}
                >
                  <ArtworkTile palette={track.palette} motif={track.motif} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="truncate text-sm font-medium text-zinc-100">
                        {track.title}
                      </span>
                      <span className="shrink-0 rounded-md bg-white/[0.07] px-1.5 py-0.5 text-[10px] text-zinc-300">
                        #{track.candidate_rank}
                      </span>
                      {track.score_source === "mert_ridge_predicted" ? (
                        <span className="shrink-0 rounded-md bg-emerald-500/15 px-1.5 py-0.5 text-[10px] font-medium text-emerald-200">
                          {track.source_type === "youtube" ? "YouTube · MERT" : "Audio · MERT"}
                        </span>
                      ) : (
                        <span className="shrink-0 rounded-md bg-white/[0.06] px-1.5 py-0.5 text-[10px] text-zinc-400">
                          Demo
                        </span>
                      )}
                    </div>
                    <div className="truncate text-xs text-zinc-400">{track.artist}</div>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-zinc-500">
                      <span>
                        V {(track.predicted_valence ?? track.demo_valence).toFixed(2)} / A{" "}
                        {(track.predicted_arousal ?? track.demo_arousal).toFixed(2)}
                      </span>
                      {track.clip_window_label && (
                        <>
                          <span>·</span>
                          <span className="text-sky-300/85">{track.clip_window_label}</span>
                        </>
                      )}
                      <span>·</span>
                      <span>
                        align {Math.round(track.goal_alignment_score * 100)}%
                      </span>
                      <span>·</span>
                      <span>
                        margin {track.margin_vs_pool_mean >= 0 ? "+" : ""}
                        {track.margin_vs_pool_mean.toFixed(3)}
                      </span>
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5">
                    {track.youtube_url && (
                      <a
                        href={track.youtube_url}
                        target="_blank"
                        rel="noreferrer"
                        className="rounded-full border border-white/10 bg-white/[0.03] p-1.5 text-zinc-300 hover:border-violet-400/40 hover:text-white"
                        title="Open on YouTube"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => onSelectTrack(track)}
                      className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors ${
                        selected
                          ? "bg-violet-400/25 text-violet-100"
                          : "border border-white/10 bg-white/[0.04] text-zinc-300 hover:text-white"
                      }`}
                    >
                      {selected ? (
                        <span className="inline-flex items-center gap-1">
                          <Check className="h-3 w-3" /> Active
                        </span>
                      ) : (
                        "Select"
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Analyzed Songs Outside This 6-Song Evaluation Pool (when >6 analyzed) */}
      {evaluation.excluded_candidates && evaluation.excluded_candidates.length > 0 && (
        <div className="rounded-3xl border border-white/[0.07] bg-white/[0.02] p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="text-sm font-medium text-zinc-200">
              Additional Analyzed Songs Outside This 6-Song Pool ({evaluation.excluded_candidates.length})
            </div>
            <span className="text-[11px] text-zinc-500">
              Task 3B/4 evaluates 6 candidates per episode; remaining songs stay visible here
            </span>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2">
            {evaluation.excluded_candidates.map((track) => (
              <div
                key={track.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.06] bg-black/20 px-4 py-3 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="rounded bg-white/[0.07] px-1.5 py-0.5 text-[10px] text-zinc-400">
                      Overall #{track.overall_rank ?? "—"}
                    </span>
                    <span className="truncate font-medium text-zinc-200">{track.title}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-zinc-500">
                    V {(track.predicted_valence ?? track.demo_valence).toFixed(3)} · A{" "}
                    {(track.predicted_arousal ?? track.demo_arousal).toFixed(3)} · Alignment{" "}
                    {Math.round(track.goal_alignment_score * 100)}%
                  </div>
                </div>
                {track.youtube_url && (
                  <a
                    href={track.youtube_url}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] text-zinc-300 hover:border-violet-400/40 hover:text-white"
                  >
                    <span>YouTube</span>
                    <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Expandable: Research Lens */}
      <div className="rounded-3xl border border-white/[0.07] bg-white/[0.02]">
        <button
          type="button"
          onClick={() => setShowResearchLens((v) => !v)}
          className="flex w-full items-center justify-between px-6 py-4 text-left text-sm font-medium text-zinc-300 hover:text-white"
        >
          <span>Research lens: margin math, risk control &amp; OSF focus context</span>
          <ChevronDown
            className={`h-4 w-4 text-zinc-400 transition-transform ${showResearchLens ? "rotate-180" : ""}`}
          />
        </button>

        {showResearchLens && (
          <div className="space-y-5 border-t border-white/[0.06] px-6 py-5 text-xs text-zinc-300">
            {/* Margin vs Threshold visual bar */}
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <span className="font-medium text-zinc-200">
                  Decision margin vs. risk-controlled threshold (rho = {evaluation.input_state.rho})
                </span>
                <span className="tabular-nums text-zinc-400">
                  margin +{margin_mean.toFixed(4)} / threshold {threshold_lambda.toFixed(4)}
                </span>
              </div>
              <div className="relative h-3 w-full overflow-hidden rounded-full bg-white/[0.07]">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    evaluation.decision === "adapt"
                      ? "bg-gradient-to-r from-violet-500 to-emerald-400"
                      : "bg-amber-400/80"
                  }`}
                  style={{ width: `${Math.min(100, (margin_mean / maxBar) * 100)}%` }}
                />
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_#fff]"
                  style={{ left: `${Math.min(98, (threshold_lambda / maxBar) * 100)}%` }}
                  title="Threshold lambda"
                />
              </div>
              <p className="text-[11px] text-zinc-500">
                Top-2 gap: +{evaluation.selection_math.margin_top2.toFixed(3)} · Pool spread (SD):{" "}
                {evaluation.selection_math.candidate_spread.toFixed(3)} · Threshold calibrated to match
                archived Task 4 empirical coverage at rho = {evaluation.input_state.rho}.
              </p>
            </div>

            {/* Archived Empirical Metrics */}
            {t4 && (
              <div className="grid gap-3 sm:grid-cols-4">
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Archived Coverage
                  </div>
                  <div className="mt-1 text-base font-semibold text-zinc-100">
                    {(Number(t4.cover) * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Harm Rate (Held-out)
                  </div>
                  <div className="mt-1 text-base font-semibold text-zinc-100">
                    {(Number(t4.harm) * 100).toFixed(1)}%{" "}
                    <span className="text-[11px] font-normal text-zinc-500">
                      (vs {(Number(t4.always_harm) * 100).toFixed(1)}%)
                    </span>
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Task 4 Gain / Adapted
                  </div>
                  <div className="mt-1 text-base font-semibold text-zinc-100">
                    +{Number(t4.gain_per_adapted).toFixed(2)} pts
                  </div>
                </div>
                <div className="rounded-xl border border-white/[0.06] bg-white/[0.02] p-3">
                  <div className="text-[10px] uppercase tracking-wider text-zinc-500">
                    Margin &gt; Random (H2)
                  </div>
                  <div className="mt-1 text-base font-semibold text-violet-200">
                    +{Number(t4.sel_minus_random).toFixed(2)} pts
                  </div>
                </div>
              </div>
            )}

            <p className="text-[11px] leading-relaxed text-zinc-400">
              {evaluation.research_context.goal_evidence_note}
            </p>

            {/* Task 3A Illustrative Projection */}
            {evaluation.task3a_projection.applicable && (
              <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4">
                <div className="font-medium text-zinc-200">
                  Illustrative Task 3A Focus Context (Exploratory, Non-Causal)
                </div>
                <p className="mt-1 text-[11px] leading-relaxed text-zinc-400">
                  {evaluation.task3a_projection.note}
                </p>
                <div className="mt-3 grid gap-2 sm:grid-cols-2">
                  {evaluation.task3a_projection.studies.map((st) => (
                    <div
                      key={st.study}
                      className="rounded-xl border border-white/[0.05] bg-black/20 px-3 py-2 text-[11px]"
                    >
                      <span className="font-medium text-zinc-200">{st.study}:</span>{" "}
                      <span>
                        baseline {(st.baseline_focus_silence * 100).toFixed(1)}% → projected{" "}
                        {(st.projected_focus * 100).toFixed(1)}% ({st.change_pts >= 0 ? "+" : ""}
                        {st.change_pts} pts)
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Navigation */}
      <div className="flex items-center justify-between pt-2">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-zinc-400 transition-colors hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Change intention</span>
        </button>

        <button
          onClick={onContinueToReflection}
          className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-7 py-3 text-sm font-medium text-white shadow-[0_10px_30px_-8px_rgba(139,92,246,0.6)] transition-all hover:brightness-110"
        >
          <span>Reflect on this session</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </motion.section>
  );
}

