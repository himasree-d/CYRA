import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { ArrowRight, BookOpen, ExternalLink, ShieldAlert, ShieldCheck, Trash2 } from "lucide-react";
import { api } from "../api/client";
import type { JournalSummary } from "../types/cyra";

interface JournalViewProps {
  onStartSession: () => void;
}

export function JournalView({ onStartSession }: JournalViewProps) {
  const [data, setData] = useState<JournalSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await api.getJournal();
      setData(res);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load journal");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const handleDelete = async (id: string) => {
    await api.deleteSession(id);
    await load();
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-4xl py-16 text-center text-sm text-zinc-400">
        Loading your session journal...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="mx-auto max-w-4xl py-16 text-center text-sm text-rose-300">
        {error ?? "Could not load journal."}
      </div>
    );
  }

  const completed = data.sessions.filter((s) => s.completed_at !== null).slice().reverse();

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-4xl space-y-8 py-4"
    >
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div className="space-y-1.5">
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-violet-300/80">
            Session Journal
          </p>
          <h2 className="font-serif text-3xl text-zinc-50 sm:text-4xl">
            How your state shifts across sessions
          </h2>
          <p className="text-sm text-zinc-400">
            Persisted locally in SQLite. Every check-in, decision, and post-listening reflection is
            yours.
          </p>
        </div>

        <button
          onClick={onStartSession}
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-5 py-2.5 text-xs font-medium text-white shadow-[0_8px_24px_-8px_rgba(139,92,246,0.6)] hover:brightness-110"
        >
          <span>New session</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </button>
      </div>

      {data.total_sessions === 0 ? (
        <div className="cyra-glass rounded-3xl p-12 text-center shadow-card">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-violet-500/15 text-violet-300 ring-1 ring-violet-400/25">
            <BookOpen className="h-5 w-5" />
          </div>
          <h3 className="text-lg font-medium text-zinc-100">No recorded sessions yet</h3>
          <p className="mx-auto mt-2 max-w-md text-sm text-zinc-400">
            Complete a reflective check-in and listening session to see your emotional trajectory,
            abstention history, and reflection notes here.
          </p>
          <button
            onClick={onStartSession}
            className="mt-6 rounded-full border border-violet-400/35 bg-violet-500/15 px-6 py-2.5 text-xs font-medium text-violet-100 hover:bg-violet-500/25"
          >
            Begin your first session
          </button>
        </div>
      ) : (
        <>
          {/* Summary Strip */}
          <div className="grid gap-3 sm:grid-cols-4">
            <div className="cyra-glass-soft rounded-2xl p-4">
              <div className="text-[11px] text-zinc-500">Sessions</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-zinc-100">
                {data.completed_sessions}{" "}
                <span className="text-xs font-normal text-zinc-500">
                  / {data.total_sessions} started
                </span>
              </div>
            </div>
            <div className="cyra-glass-soft rounded-2xl p-4">
              <div className="text-[11px] text-zinc-500">Adapted / Abstained</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-zinc-100">
                {data.adapt_count}{" "}
                <span className="text-sm font-normal text-zinc-500">/ {data.abstain_count}</span>
              </div>
            </div>
            <div className="cyra-glass-soft rounded-2xl p-4">
              <div className="text-[11px] text-zinc-500">Mean Pleasantness Shift</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-violet-200">
                {data.mean_delta_valence !== null
                  ? `${data.mean_delta_valence >= 0 ? "+" : ""}${Math.round(data.mean_delta_valence * 100)}%`
                  : "—"}
              </div>
            </div>
            <div className="cyra-glass-soft rounded-2xl p-4">
              <div className="text-[11px] text-zinc-500">Mean Energy Shift</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-indigo-200">
                {data.mean_delta_arousal !== null
                  ? `${data.mean_delta_arousal >= 0 ? "+" : ""}${Math.round(data.mean_delta_arousal * 100)}%`
                  : "—"}
              </div>
            </div>
          </div>

          {/* Trajectory Visualization across Completed Sessions */}
          {completed.length > 0 && (
            <div className="cyra-glass rounded-3xl p-6 shadow-card">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-medium text-zinc-100">
                    Self-Reported Session Trajectory
                  </h3>
                  <p className="text-xs text-zinc-500">
                    Pre-session (hollow) → Post-session (filled) across completed reflections
                  </p>
                </div>
                <div className="flex items-center gap-4 text-[11px] text-zinc-400">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-violet-400" /> Pleasantness
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2 w-2 rounded-full bg-indigo-400" /> Energy
                  </span>
                </div>
              </div>

              <div className="mt-5 overflow-x-auto">
                <svg
                  viewBox={`0 0 ${Math.max(460, completed.length * 110)} 170`}
                  className="h-44 w-full min-w-[440px]"
                >
                  {[0.25, 0.5, 0.75].map((lvl) => (
                    <line
                      key={lvl}
                      x1="20"
                      x2={Math.max(440, completed.length * 110 - 20)}
                      y1={140 - lvl * 110}
                      y2={140 - lvl * 110}
                      stroke="rgba(255,255,255,0.06)"
                      strokeDasharray="3 4"
                    />
                  ))}
                  {completed.map((s, idx) => {
                    const x = 55 + idx * 96;
                    const yPreV = 140 - s.pre_valence * 110;
                    const yPostV = 140 - (s.post_valence ?? s.pre_valence) * 110;
                    const yPreA = 140 - s.pre_arousal * 110;
                    const yPostA = 140 - (s.post_arousal ?? s.pre_arousal) * 110;
                    return (
                      <g key={s.id}>
                        <line
                          x1={x - 10}
                          y1={yPreV}
                          x2={x - 10}
                          y2={yPostV}
                          stroke="#A78BFA"
                          strokeWidth="2"
                        />
                        <circle
                          cx={x - 10}
                          cy={yPreV}
                          r="4"
                          fill="#07070C"
                          stroke="#A78BFA"
                          strokeWidth="1.8"
                        />
                        <circle cx={x - 10} cy={yPostV} r="4.5" fill="#A78BFA" />

                        <line
                          x1={x + 10}
                          y1={yPreA}
                          x2={x + 10}
                          y2={yPostA}
                          stroke="#6366F1"
                          strokeWidth="2"
                        />
                        <circle
                          cx={x + 10}
                          cy={yPreA}
                          r="4"
                          fill="#07070C"
                          stroke="#6366F1"
                          strokeWidth="1.8"
                        />
                        <circle cx={x + 10} cy={yPostA} r="4.5" fill="#6366F1" />

                        <text
                          x={x}
                          y="162"
                          textAnchor="middle"
                          fill="#71717A"
                          fontSize="10"
                        >
                          #{idx + 1} · {s.goal}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Honest Personal Calibration Note */}
              <div className="mt-4 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-xs text-zinc-400">
                <span className="font-medium text-zinc-200">
                  Personal level calibration (k = {data.personal_calibration.k_completed_with_track}):
                </span>{" "}
                valence offset{" "}
                <span className="tabular-nums text-zinc-200">
                  {data.personal_calibration.valence_offset >= 0 ? "+" : ""}
                  {data.personal_calibration.valence_offset}
                </span>
                , arousal offset{" "}
                <span className="tabular-nums text-zinc-200">
                  {data.personal_calibration.arousal_offset >= 0 ? "+" : ""}
                  {data.personal_calibration.arousal_offset}
                </span>
                . {data.personal_calibration.research_caveat}
              </div>
            </div>
          )}

          {/* Session History Cards */}
          <div className="space-y-3">
            {data.sessions.map((s) => {
              const trackMeta = s.played_track_id
                ? s.candidates.find((c) => c.id === s.played_track_id)
                : undefined;
              const valScore = trackMeta?.predicted_valence ?? trackMeta?.demo_valence;
              const aroScore = trackMeta?.predicted_arousal ?? trackMeta?.demo_arousal;

              return (
                <div
                  key={s.id}
                  className="cyra-glass-soft rounded-2xl p-5 transition-colors hover:border-white/15"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full border border-violet-400/25 bg-violet-500/15 px-2.5 py-0.5 text-[11px] font-medium capitalize text-violet-200">
                          {s.goal}
                        </span>
                        {s.decision === "adapt" ? (
                          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] text-emerald-200">
                            <ShieldCheck className="h-3 w-3" /> Adapted
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 rounded-full border border-indigo-400/25 bg-indigo-500/10 px-2.5 py-0.5 text-[11px] text-indigo-200">
                            <ShieldAlert className="h-3 w-3" /> Abstained
                          </span>
                        )}
                        {trackMeta?.score_source === "mert_ridge_predicted" && (
                          <span className="rounded-full border border-sky-400/25 bg-sky-500/10 px-2.5 py-0.5 text-[10px] font-medium text-sky-200">
                            {trackMeta.source_type === "youtube" ? "YouTube · MERT+Ridge" : "Audio · MERT+Ridge"}
                          </span>
                        )}
                        <span className="text-[11px] text-zinc-500">
                          {new Date(s.created_at).toLocaleString()}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center gap-2 text-sm font-medium text-zinc-100">
                        <span>
                          {s.played_track_title
                            ? `${s.played_track_title}${s.played_track_artist ? ` · ${s.played_track_artist}` : ""}`
                            : "Session started (reflection pending)"}
                        </span>
                        {trackMeta?.youtube_url && (
                          <a
                            href={trackMeta.youtube_url}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-0.5 text-[11px] font-normal text-violet-200 hover:border-violet-400/40"
                          >
                            <span>Open on YouTube</span>
                            <ExternalLink className="h-3 w-3" />
                          </a>
                        )}
                      </div>
                    </div>

                    <button
                      onClick={() => handleDelete(s.id)}
                      className="rounded-lg p-1.5 text-zinc-500 transition-colors hover:bg-white/[0.05] hover:text-rose-300"
                      title="Delete session"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1 text-xs text-zinc-400">
                    <span>
                      Pre: V {Math.round(s.pre_valence * 100)}% / E {Math.round(s.pre_arousal * 100)}%
                    </span>
                    {s.post_valence !== null && s.post_arousal !== null && (
                      <span>
                        Post: V {Math.round(s.post_valence * 100)}% / E{" "}
                        {Math.round(s.post_arousal * 100)}%
                      </span>
                    )}
                    {valScore !== undefined && aroScore !== undefined && (
                      <span>
                        Track V {valScore.toFixed(3)} / A {aroScore.toFixed(3)}
                        {trackMeta?.clip_window_label ? ` · Segment ${trackMeta.clip_window_label}` : ""}
                        {trackMeta?.goal_alignment_score !== undefined
                          ? ` · Alignment ${Math.round(trackMeta.goal_alignment_score * 100)}%`
                          : ""}
                      </span>
                    )}
                    <span>
                      Margin +{s.margin_mean.toFixed(3)} vs. {s.threshold_lambda.toFixed(3)} (rho{" "}
                      {s.rho})
                    </span>
                    {s.fit_rating !== null && <span>Fit: {s.fit_rating}/5</span>}
                  </div>

                  {s.reflection_note && (
                    <p className="mt-3 border-t border-white/[0.06] pt-2.5 text-xs italic text-zinc-300">
                      &ldquo;{s.reflection_note}&rdquo;
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </>
      )}
    </motion.section>
  );
}

