import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import {
  AlertCircle,
  CheckCircle2,
  Cpu,
  FileText,
  Info,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { api } from "../api/client";
import type { ComputationalEvaluationBundle, GoalType, ResearchBundle } from "../types/cyra";

type ResearchSection =
  | "evaluation"
  | "task1"
  | "task2"
  | "task3a"
  | "task3b"
  | "task4"
  | "honesty";

const SECTIONS: Array<{ id: ResearchSection; label: string }> = [
  { id: "evaluation", label: "Evaluation Dashboard" },
  { id: "task1", label: "Perceived Emotion" },
  { id: "task2", label: "Felt Emotion" },
  { id: "task3a", label: "Attentional State" },
  { id: "task3b", label: "Offline Adaptation" },
  { id: "task4", label: "Selective Abstention" },
  { id: "honesty", label: "Archive & Scope" },
];

function fmt(val: string | number | boolean | null | undefined, digits = 3): string {
  if (val === null || val === undefined) return "—";
  if (typeof val === "boolean") return val ? "Yes" : "No";
  if (typeof val === "number") return Number.isInteger(val) ? String(val) : val.toFixed(digits);
  return String(val);
}

export function ResearchView() {
  const [bundle, setBundle] = useState<ResearchBundle | null>(null);
  const [evaluation, setEvaluation] = useState<ComputationalEvaluationBundle | null>(null);
  const [section, setSection] = useState<ResearchSection>("evaluation");
  const [selectedGoal, setSelectedGoal] = useState<GoalType>("energize");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([api.getResearch(), api.getEvaluation()])
      .then(([resBundle, resEval]) => {
        setBundle(resBundle);
        setEvaluation(resEval);
        setError(null);
      })
      .catch((err) => setError(err instanceof Error ? err.message : "Failed to load research data"))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="mx-auto max-w-5xl py-16 text-center text-sm text-zinc-400">
        Loading verified research archive...
      </div>
    );
  }

  if (error || !bundle) {
    return (
      <div className="mx-auto max-w-5xl py-16 text-center text-sm text-rose-300">
        {error ?? "Research archive unavailable."}
      </div>
    );
  }

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="mx-auto max-w-5xl space-y-7 py-4"
    >
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-violet-300/80">
          Empirical Evidence &amp; Computational Evaluation
        </p>
        <h2 className="font-serif text-3xl text-zinc-50 sm:text-4xl">
          CYRA Research &amp; Evaluation Dashboard
        </h2>
        <p className="max-w-3xl text-sm leading-relaxed text-zinc-400">
          Combines actual archived research outputs (Tasks 1–4), observed centre-crop diagnostics,
          saved Music Library MERT + Ridge predictions, and recorded SQLite session decisions —
          with zero synthetic participant data.
        </p>
      </div>

      {/* Section Switcher */}
      <div className="flex flex-wrap gap-2">
        {SECTIONS.map((s) => (
          <button
            key={s.id}
            onClick={() => setSection(s.id)}
            className={`rounded-full px-4 py-2 text-xs font-medium transition-all ${
              section === s.id
                ? "bg-violet-500/20 text-violet-100 ring-1 ring-violet-400/40"
                : "border border-white/[0.08] bg-white/[0.02] text-zinc-400 hover:text-zinc-200"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {/* COMPUTATIONAL EVALUATION DASHBOARD */}
      {section === "evaluation" && evaluation && (() => {
        const active3b =
          evaluation.task3b.live_evaluations.find((e) => e.goal === selectedGoal) ??
          evaluation.task3b.live_evaluations[0];
        const maxHistCount = Math.max(
          1,
          ...evaluation.task1.live_distribution.valence.histogram.map((b) => b.count),
          ...evaluation.task1.live_distribution.arousal.histogram.map((b) => b.count)
        );

        return (
          <div className="space-y-7">
            {/* Executive Summary Strip */}
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="cyra-glass-soft rounded-2xl p-4">
                <div className="text-[11px] text-zinc-500">Analyzed Library Songs</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-zinc-100">
                  {evaluation.task1.live_distribution.count}
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  MERT-v1-95M (L3–8) · DEAM Ridge
                </div>
              </div>
              <div className="cyra-glass-soft rounded-2xl p-4">
                <div className="text-[11px] text-zinc-500">Centre-Crop Mean Shift</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-violet-200">
                  {evaluation.centre_crop_sensitivity.mean_delta_valence >= 0 ? "+" : ""}
                  {evaluation.centre_crop_sensitivity.mean_delta_valence.toFixed(3)} V
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  {evaluation.centre_crop_sensitivity.mean_delta_arousal >= 0 ? "+" : ""}
                  {evaluation.centre_crop_sensitivity.mean_delta_arousal.toFixed(3)} A (n=6 songs)
                </div>
              </div>
              <div className="cyra-glass-soft rounded-2xl p-4">
                <div className="text-[11px] text-zinc-500">Task 3B Rule Check</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-emerald-200">
                  {evaluation.task3b.live_evaluations.filter((e) => e.rule_verified).length} /{" "}
                  {evaluation.task3b.live_evaluations.length || 3}
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  argmax(s · score) verified
                </div>
              </div>
              <div className="cyra-glass-soft rounded-2xl p-4">
                <div className="text-[11px] text-zinc-500">Recorded SQLite Sessions</div>
                <div className="mt-1 text-2xl font-semibold tabular-nums text-zinc-100">
                  {evaluation.task4.recorded_sessions.adapt_count}{" "}
                  <span className="text-xs font-normal text-emerald-300">adapt</span> /{" "}
                  {evaluation.task4.recorded_sessions.abstain_count}{" "}
                  <span className="text-xs font-normal text-indigo-300">abstain</span>
                </div>
                <div className="mt-1 text-[11px] text-zinc-400">
                  {evaluation.task4.recorded_sessions.total_sessions} total ·{" "}
                  {evaluation.task4.recorded_sessions.completed_reflections} reflected
                </div>
              </div>
            </div>

            {/* 1. TASK 1 */}
            <div className="cyra-glass rounded-3xl p-6 shadow-card space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
                    1 · Task 1 — Perceived Emotion Model
                  </span>
                  <h3 className="mt-1 text-lg font-medium text-zinc-100">
                    Live MERT + Ridge Predictions, Distribution &amp; Cross-Dataset Benchmarks
                  </h3>
                </div>
                {evaluation.model_summary.loaded && (
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-400/25 bg-emerald-500/10 px-3 py-1 text-[11px] text-emerald-200">
                    <Cpu className="h-3.5 w-3.5" />
                    DEAM n={evaluation.model_summary.n_samples_seen} · &alpha;=
                    {evaluation.model_summary.valence_alpha} · intercept V{" "}
                    {evaluation.model_summary.valence_intercept} / A{" "}
                    {evaluation.model_summary.arousal_intercept}
                  </span>
                )}
              </div>

              {/* Live Distribution Histograms */}
              <div className="grid gap-4 md:grid-cols-2">
                {(
                  [
                    {
                      label: "Live Predicted Valence Distribution",
                      stats: evaluation.task1.live_distribution.valence,
                      barClass: "bg-violet-400",
                    },
                    {
                      label: "Live Predicted Arousal Distribution",
                      stats: evaluation.task1.live_distribution.arousal,
                      barClass: "bg-emerald-400",
                    },
                  ] as const
                ).map((dim) => (
                  <div
                    key={dim.label}
                    className="rounded-2xl border border-white/[0.07] bg-black/25 p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-zinc-200">{dim.label}</span>
                      <span className="tabular-nums text-zinc-400">
                        mean {fmt(dim.stats.mean)} · std {fmt(dim.stats.std)} · [{fmt(dim.stats.min)},{" "}
                        {fmt(dim.stats.max)}]
                      </span>
                    </div>
                    <div className="space-y-1.5">
                      {dim.stats.histogram.map((b) => (
                        <div key={b.bucket} className="flex items-center gap-2 text-[11px]">
                          <span className="w-14 shrink-0 tabular-nums text-zinc-400">
                            {b.bucket}
                          </span>
                          <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/[0.06]">
                            <div
                              className={`h-full rounded-full ${dim.barClass}`}
                              style={{ width: `${(b.count / maxHistCount) * 100}%` }}
                            />
                          </div>
                          <span className="w-5 text-right tabular-nums text-zinc-300">
                            {b.count}
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>

              {/* Live Song Predictions Table */}
              {evaluation.task1.live_distribution.songs.length > 0 && (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-white/10 text-zinc-400">
                      <tr>
                        <th className="py-2 pr-3">Saved Library Song</th>
                        <th className="py-2 pr-3">Analyzed Segment</th>
                        <th className="py-2 pr-3">Predicted Valence</th>
                        <th className="py-2 pr-3">Predicted Arousal</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/[0.05] text-zinc-200">
                      {evaluation.task1.live_distribution.songs.map((s) => (
                        <tr key={s.id}>
                          <td className="py-2 pr-3 font-medium">{s.title}</td>
                          <td className="py-2 pr-3 tabular-nums text-sky-200">
                            {s.clip_window_label}
                          </td>
                          <td className="py-2 pr-3 tabular-nums text-violet-200">
                            {s.valence.toFixed(4)}
                          </td>
                          <td className="py-2 pr-3 tabular-nums text-emerald-200">
                            {s.arousal.toFixed(4)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* Cross-Dataset Archived Results + Variance Compression Note */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-2">
                  <div className="text-xs font-medium text-zinc-200">
                    Archived Task 1 Cross-Dataset Benchmarks (MERT + Ridge)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-white/10 text-zinc-500">
                        <tr>
                          <th className="py-1.5 pr-2">Setting</th>
                          <th className="py-1.5 pr-2">Dim</th>
                          <th className="py-1.5 pr-2">r</th>
                          <th className="py-1.5 pr-2">CCC</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04] text-zinc-300">
                        {evaluation.task1.archived_summary
                          .filter((r) => r.model === "MERT+ridge")
                          .slice(0, 6)
                          .map((r, idx) => (
                            <tr key={idx}>
                              <td className="py-1.5 pr-2">
                                {fmt(r.train)} &rarr; {fmt(r.test)}
                              </td>
                              <td className="py-1.5 pr-2 capitalize">{fmt(r.dim)}</td>
                              <td className="py-1.5 pr-2 tabular-nums">{fmt(r.r)}</td>
                              <td className="py-1.5 pr-2 tabular-nums">{fmt(r.ccc)}</td>
                            </tr>
                          ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4 space-y-2">
                  <div className="text-xs font-medium text-zinc-200">
                    Archived Prediction Spread (Ridge Shrinkage Diagnostics)
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-white/10 text-zinc-500">
                        <tr>
                          <th className="py-1.5 pr-2">Setting</th>
                          <th className="py-1.5 pr-2">Dim</th>
                          <th className="py-1.5 pr-2">True SD</th>
                          <th className="py-1.5 pr-2">Pred SD</th>
                          <th className="py-1.5 pr-2">SD Ratio</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04] text-zinc-300">
                        {evaluation.task1.archived_extras.map((r, idx) => (
                          <tr key={idx}>
                            <td className="py-1.5 pr-2">{fmt(r.setting)}</td>
                            <td className="py-1.5 pr-2 capitalize">{fmt(r.dim)}</td>
                            <td className="py-1.5 pr-2 tabular-nums">{fmt(r.true_std)}</td>
                            <td className="py-1.5 pr-2 tabular-nums">{fmt(r.pred_std)}</td>
                            <td className="py-1.5 pr-2 tabular-nums text-amber-200">
                              {fmt(r.std_ratio)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[11px] text-zinc-400">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
                <span>{evaluation.task1.unavailable_note}</span>
              </div>
            </div>

            {/* 2. CENTRE-CROP SENSITIVITY */}
            <div className="cyra-glass rounded-3xl p-6 shadow-card space-y-4">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
                  2 · Centre-Crop Sensitivity
                </span>
                <h3 className="mt-1 text-lg font-medium text-zinc-100">
                  First 30 Seconds (Intro) vs. Centre 30 Seconds Across Real Songs
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-zinc-400">
                  Training in Task 1 used 30-second centre crops. Extracting the centre 30s
                  ((duration &minus; 30) / 2) avoids quiet or spoken intros on full-length YouTube
                  songs, increasing valence by up to +{evaluation.centre_crop_sensitivity.max_delta_valence.toFixed(4)} and arousal by up to +{evaluation.centre_crop_sensitivity.max_delta_arousal.toFixed(4)}.
                </p>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-zinc-400">
                    <tr>
                      <th className="py-2 pr-3">Song</th>
                      <th className="py-2 pr-3">Intro (00:00–00:30)</th>
                      <th className="py-2 pr-3">Centre 30s Window</th>
                      <th className="py-2 pr-3">Centre V / A</th>
                      <th className="py-2 pr-3">&Delta; Valence</th>
                      <th className="py-2 pr-3">&Delta; Arousal</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-zinc-200">
                    {evaluation.centre_crop_sensitivity.rows.map((r) => (
                      <tr key={r.video_id}>
                        <td className="py-2 pr-3">
                          <div className="font-medium">{r.title}</div>
                          <div className="text-[10px] text-zinc-500">
                            {r.category} · {r.duration_sec}s
                          </div>
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-zinc-400">
                          {r.intro_valence.toFixed(4)} / {r.intro_arousal.toFixed(4)}
                        </td>
                        <td className="py-2 pr-3 tabular-nums text-sky-200">{r.centre_window}</td>
                        <td className="py-2 pr-3 tabular-nums">
                          {r.centre_valence.toFixed(4)} / {r.centre_arousal.toFixed(4)}
                        </td>
                        <td
                          className={`py-2 pr-3 tabular-nums font-medium ${
                            r.delta_valence >= 0 ? "text-emerald-300" : "text-amber-300"
                          }`}
                        >
                          {r.delta_valence >= 0 ? "+" : ""}
                          {r.delta_valence.toFixed(4)}
                        </td>
                        <td
                          className={`py-2 pr-3 tabular-nums font-medium ${
                            r.delta_arousal >= 0 ? "text-emerald-300" : "text-amber-300"
                          }`}
                        >
                          {r.delta_arousal >= 0 ? "+" : ""}
                          {r.delta_arousal.toFixed(4)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 3. TASK 3B */}
            <div className="cyra-glass rounded-3xl p-6 shadow-card space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
                    3 · Task 3B — Candidate Ranking &amp; Selection Rule
                  </span>
                  <h3 className="mt-1 text-lg font-medium text-zinc-100">
                    Live 6-Candidate Ranking on Saved Library Songs
                  </h3>
                </div>

                <div className="flex items-center gap-1.5 rounded-full border border-white/10 bg-black/25 p-1">
                  {(["calm", "energize", "uplift"] as const).map((g) => (
                    <button
                      key={g}
                      onClick={() => setSelectedGoal(g)}
                      className={`rounded-full px-3 py-1 text-xs font-medium capitalize transition-colors ${
                        selectedGoal === g
                          ? "bg-violet-500/25 text-violet-100 ring-1 ring-violet-400/40"
                          : "text-zinc-400 hover:text-zinc-200"
                      }`}
                    >
                      {g}
                    </button>
                  ))}
                </div>
              </div>

              {active3b && (
                <div className="space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-emerald-400/20 bg-emerald-500/[0.05] px-4 py-3 text-xs">
                    <div>
                      <span className="font-medium text-emerald-200">
                        Selected Rank #1: {active3b.selected_candidate.title}
                      </span>
                      <span className="ml-2 text-zinc-300">
                        ({active3b.dimension} = {active3b.selected_candidate.target_score.toFixed(3)} ·
                        pool mean = {active3b.selection_math.pool_mean_target.toFixed(3)})
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1 font-medium text-emerald-200">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      Rule argmax(sign &times; score) verified ({active3b.sign > 0 ? "+1" : "-1"})
                    </span>
                  </div>

                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs">
                      <thead className="border-b border-white/10 text-zinc-400">
                        <tr>
                          <th className="py-2 pr-3">Rank</th>
                          <th className="py-2 pr-3">Candidate</th>
                          <th className="py-2 pr-3">Segment</th>
                          <th className="py-2 pr-3">Valence</th>
                          <th className="py-2 pr-3">Arousal</th>
                          <th className="py-2 pr-3">Alignment</th>
                          <th className="py-2 pr-3">Margin vs Mean</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.05] text-zinc-200">
                        {active3b.candidates.map((c) => (
                          <tr
                            key={c.id}
                            className={c.candidate_rank === 1 ? "bg-violet-500/10" : ""}
                          >
                            <td className="py-2 pr-3 font-medium">#{c.candidate_rank}</td>
                            <td className="py-2 pr-3 font-medium">{c.title}</td>
                            <td className="py-2 pr-3 tabular-nums text-sky-200">
                              {c.clip_window_label ?? "—"}
                            </td>
                            <td className="py-2 pr-3 tabular-nums">
                              {(c.predicted_valence ?? c.demo_valence).toFixed(3)}
                            </td>
                            <td className="py-2 pr-3 tabular-nums">
                              {(c.predicted_arousal ?? c.demo_arousal).toFixed(3)}
                            </td>
                            <td className="py-2 pr-3 tabular-nums">
                              {Math.round(c.goal_alignment_score * 100)}%
                            </td>
                            <td className="py-2 pr-3 tabular-nums">
                              {c.margin_vs_pool_mean >= 0 ? "+" : ""}
                              {c.margin_vs_pool_mean.toFixed(4)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {active3b.excluded_candidates.length > 0 && (
                    <p className="text-[11px] text-zinc-400">
                      Outside this 6-song pool ({active3b.excluded_candidates.length} song):{" "}
                      {active3b.excluded_candidates
                        .map((c) => `#${c.overall_rank} ${c.title} (${c.target_score.toFixed(3)})`)
                        .join(", ")}
                    </p>
                  )}
                </div>
              )}

              <div className="flex items-start gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[11px] text-zinc-400">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
                <span>{evaluation.task3b.unavailable_note}</span>
              </div>
            </div>

            {/* 4. TASK 4 */}
            <div className="cyra-glass rounded-3xl p-6 shadow-card space-y-5">
              <div>
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
                  4 · Task 4 — Selective Adaptation, Margins &amp; Threshold &lambda;
                </span>
                <h3 className="mt-1 text-lg font-medium text-zinc-100">
                  Live Margin vs. Threshold &lambda; Across Risk Postures &amp; Recorded Sessions
                </h3>
              </div>

              <div className="grid gap-5 lg:grid-cols-2">
                <div className="space-y-2">
                  <div className="text-xs font-medium text-zinc-200">
                    Live Library Evaluation Across &rho; Thresholds
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-white/[0.07] bg-black/20 p-3">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-white/10 text-zinc-400">
                        <tr>
                          <th className="py-1.5 pr-2">Goal</th>
                          <th className="py-1.5 pr-2">&rho;</th>
                          <th className="py-1.5 pr-2">Margin</th>
                          <th className="py-1.5 pr-2">&lambda;</th>
                          <th className="py-1.5 pr-2">Decision</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04] text-zinc-200">
                        {evaluation.task4.live_rho_grid.map((row, idx) => (
                          <tr
                            key={idx}
                            className={row.rho === 0.75 ? "bg-violet-500/10" : ""}
                          >
                            <td className="py-1.5 pr-2 capitalize font-medium">{row.goal}</td>
                            <td className="py-1.5 pr-2 tabular-nums">{row.rho.toFixed(2)}</td>
                            <td className="py-1.5 pr-2 tabular-nums">
                              +{row.margin_mean.toFixed(4)}
                            </td>
                            <td className="py-1.5 pr-2 tabular-nums text-violet-300">
                              {row.threshold_lambda.toFixed(4)}
                            </td>
                            <td className="py-1.5 pr-2">
                              {row.decision === "adapt" ? (
                                <span className="inline-flex items-center gap-1 text-emerald-300">
                                  <ShieldCheck className="h-3 w-3" /> Adapt
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-indigo-300">
                                  <ShieldAlert className="h-3 w-3" /> Abstain
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="text-xs font-medium text-zinc-200">
                    Recorded SQLite Session Decisions ({evaluation.task4.recorded_sessions.total_sessions})
                  </div>
                  <div className="overflow-x-auto rounded-2xl border border-white/[0.07] bg-black/20 p-3">
                    <table className="w-full text-left text-[11px]">
                      <thead className="border-b border-white/10 text-zinc-400">
                        <tr>
                          <th className="py-1.5 pr-2">Goal</th>
                          <th className="py-1.5 pr-2">Margin</th>
                          <th className="py-1.5 pr-2">&lambda;</th>
                          <th className="py-1.5 pr-2">Decision</th>
                          <th className="py-1.5 pr-2">Track</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-white/[0.04] text-zinc-200">
                        {evaluation.task4.recorded_sessions.records.map((rec) => (
                          <tr key={rec.id}>
                            <td className="py-1.5 pr-2 capitalize">{rec.goal}</td>
                            <td className="py-1.5 pr-2 tabular-nums">
                              +{rec.margin_mean.toFixed(4)}
                            </td>
                            <td className="py-1.5 pr-2 tabular-nums text-violet-300">
                              {rec.threshold_lambda.toFixed(4)}
                            </td>
                            <td className="py-1.5 pr-2 capitalize">
                              {rec.decision === "adapt" ? (
                                <span className="text-emerald-300">adapt</span>
                              ) : (
                                <span className="text-indigo-300">abstain</span>
                              )}
                            </td>
                            <td className="max-w-[140px] truncate py-1.5 pr-2 text-zinc-400">
                              {rec.played_track_title ?? rec.selected_track_title ?? "—"}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="flex items-start gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] px-4 py-3 text-[11px] text-zinc-400">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-violet-300" />
                <span>{evaluation.task4.unavailable_note}</span>
              </div>
            </div>

            {/* 5. TASK 2 & TASK 3A + OFFLINE vs LIVE BOUNDARY */}
            <div className="grid gap-5 md:grid-cols-2">
              <div className="cyra-glass rounded-3xl p-6 space-y-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-violet-300">
                  5A · Task 2 &amp; Task 3A Archived Findings
                </span>
                <h3 className="text-base font-medium text-zinc-100">
                  Felt Emotion (HKU956) &amp; Attentional State (OSF)
                </h3>
                <ul className="space-y-2 text-xs leading-relaxed text-zinc-300">
                  <li>
                    <strong className="text-zinc-100">Task 2 (HKU956, 30 listeners):</strong>{" "}
                    Audio predicts felt arousal (r = 0.585 known / 0.566 new) much better than felt
                    valence (r = 0.218 / 0.174). Zero-shot DEAM model transfers to felt arousal (r =
                    0.571) vs. felt valence (r = 0.097).
                  </li>
                  <li>
                    <strong className="text-zinc-100">Personality &amp; Physiology:</strong> Neither
                    TIPI scores nor Empatica E4 physiology improved over audio alone (95% CIs span
                    0).
                  </li>
                  <li>
                    <strong className="text-zinc-100">Task 3A (OSF N=392 across 4 studies):</strong>{" "}
                    Self-selected music lowered mind-wandering (g = &minus;0.283, Holm p &lt; 0.001)
                    and raised task-focus (g = +0.166, Holm p = 0.004), with no reliable change in
                    RT, RT variability, or errors.
                  </li>
                </ul>
              </div>

              <div className="cyra-glass rounded-3xl p-6 space-y-3">
                <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-emerald-300">
                  5B · Research vs. Live Application Boundary
                </span>
                <h3 className="text-base font-medium text-zinc-100">
                  What Is Archived Offline vs. What Runs Live
                </h3>
                <div className="space-y-2.5 text-xs">
                  <div>
                    <div className="font-medium text-emerald-200">Live Application Functionality</div>
                    <ul className="mt-1 space-y-1 text-zinc-300">
                      {evaluation.scope_boundary.live_application_functionality.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="border-t border-white/[0.07] pt-2.5">
                    <div className="font-medium text-amber-200">
                      Offline Research Findings Only (Not Live Sensors)
                    </div>
                    <ul className="mt-1 space-y-1 text-zinc-400">
                      {evaluation.scope_boundary.offline_research_only.map((item, i) => (
                        <li key={i}>• {item}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        );
      })()}

      {/* TASK 1 */}
      {section === "task1" && (
        <div className="space-y-6">
          <div className="cyra-glass rounded-3xl p-6 shadow-card space-y-4">
            <h3 className="text-lg font-medium text-zinc-100">
              Task 1: Cross-Dataset Perceived Emotion (DEAM &harr; PMEmo, Frozen MERT-v1-95M)
            </h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              Frozen MERT-v1-95M embeddings (layers 3–8, 30s centre crop) with Ridge regression
              generalize across DEAM (1,802 songs) and PMEmo2019 (767 songs) and outperform
              89-feature handcrafted librosa baselines in all four cross-dataset settings.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="py-2 pr-3">Model</th>
                    <th className="py-2 pr-3">Train &rarr; Test</th>
                    <th className="py-2 pr-3">Dim</th>
                    <th className="py-2 pr-3">r</th>
                    <th className="py-2 pr-3">rho</th>
                    <th className="py-2 pr-3">RMSE</th>
                    <th className="py-2 pr-3">CCC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-zinc-200">
                  {bundle.task1.summary.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2 pr-3 font-medium">{fmt(row.model)}</td>
                      <td className="py-2 pr-3 text-zinc-300">
                        {fmt(row.train)} &rarr; {fmt(row.test)}
                      </td>
                      <td className="py-2 pr-3 capitalize">{fmt(row.dim)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.r)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.rho)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.rmse)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.ccc)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="cyra-glass-soft rounded-3xl p-5">
            <div className="mb-3 text-xs font-medium text-zinc-300">
              Archived Figure · Cross-Dataset Scatter (DEAM &harr; PMEmo)
            </div>
            <img
              src={bundle.task1.figure}
              alt="Task 1 Cross-Dataset Scatter"
              className="mx-auto max-h-[440px] rounded-2xl bg-white p-2"
            />
          </div>
        </div>
      )}

      {/* TASK 2 */}
      {section === "task2" && (
        <div className="space-y-6">
          <div className="cyra-glass rounded-3xl p-6 shadow-card space-y-4">
            <h3 className="text-lg font-medium text-zinc-100">
              Task 2: Felt Emotion, Listener Differences &amp; Zero-Shot Bridge (HKU956)
            </h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              Across 953 records from 30 listeners and 590 Jamendo songs, audio strongly predicts
              felt arousal (r = 0.585 known / 0.566 new listeners) but weakly predicts felt valence
              (r = 0.218 / 0.174). Neither TIPI personality nor Empatica E4 wrist physiology improved
              prediction over audio alone; 20-shot offset calibration mainly corrected listener
              rating level.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="py-2 pr-3">Target</th>
                    <th className="py-2 pr-3">Model (Known Listeners, Held-Out Songs)</th>
                    <th className="py-2 pr-3">r</th>
                    <th className="py-2 pr-3">rho</th>
                    <th className="py-2 pr-3">RMSE</th>
                    <th className="py-2 pr-3">CCC</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-zinc-200">
                  {bundle.task2.audio_baselines.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2 pr-3 capitalize">{fmt(row.target)}</td>
                      <td className="py-2 pr-3 font-medium">{fmt(row.model)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.r)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.rho)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.rmse)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.ccc)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="pt-2">
              <div className="mb-2 text-xs font-medium text-zinc-300">
                Zero-Shot Bridge: Task 1 Perceived Models Applied to HKU956 Felt Ratings
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-white/10 text-zinc-400">
                    <tr>
                      <th className="py-2 pr-3">Trained On</th>
                      <th className="py-2 pr-3">Target</th>
                      <th className="py-2 pr-3">Zero-Shot r</th>
                      <th className="py-2 pr-3">Within-Listener r</th>
                      <th className="py-2 pr-3">r w/ 20 Ratings</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/[0.05] text-zinc-200">
                    {bundle.task2.task1_on_felt.map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-2 pr-3 font-medium">{fmt(row.trained_on)}</td>
                        <td className="py-2 pr-3 capitalize">{fmt(row.target)}</td>
                        <td className="py-2 pr-3 tabular-nums">
                          {fmt(row.zero_shot_r)} [{fmt(row.ci_lo)}, {fmt(row.ci_hi)}]
                        </td>
                        <td className="py-2 pr-3 tabular-nums">{fmt(row.within_listener_r)}</td>
                        <td className="py-2 pr-3 tabular-nums">{fmt(row.r_with_20_ratings)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <div className="cyra-glass-soft rounded-3xl p-5">
            <div className="mb-3 text-xs font-medium text-zinc-300">
              Archived Figure · Task 2 Summary (Known, New Listeners, Physiology)
            </div>
            <img
              src={bundle.task2.figure}
              alt="Task 2 HKU956 Summary"
              className="mx-auto rounded-2xl bg-white p-2"
            />
          </div>
        </div>
      )}

      {/* TASK 3A */}
      {section === "task3a" && (
        <div className="space-y-6">
          <div className="cyra-glass rounded-3xl p-6 shadow-card space-y-4">
            <h3 className="text-lg font-medium text-zinc-100">
              Task 3A: Attentional State Across Public Sustained-Attention Studies
            </h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              Random-effects pooling across OSF 8u6bm (Exp1 N=106, Exp2 N=77) and OSF n9w5m
              (N=209, Easy &amp; Hard) comparing self-selected music vs. silence within person.
              Music reduced mind-wandering (g = -0.283) and slightly raised task-focus (g = +0.166),
              without reliable change in RT, RT variability, or errors after Holm correction.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="py-2 pr-3">Outcome</th>
                    <th className="py-2 pr-3">Studies</th>
                    <th className="py-2 pr-3">Pooled Hedges g</th>
                    <th className="py-2 pr-3">95% CI</th>
                    <th className="py-2 pr-3">I&sup2; (%)</th>
                    <th className="py-2 pr-3">Holm p</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-zinc-200">
                  {bundle.task3a.pooled_effects.map((row, idx) => (
                    <tr key={idx}>
                      <td className="py-2 pr-3 font-medium uppercase">{fmt(row.outcome)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.k_studies, 0)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.pooled_g)}</td>
                      <td className="py-2 pr-3 tabular-nums">
                        [{fmt(row.ci_lo)}, {fmt(row.ci_hi)}]
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.I2, 1)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.p_holm, 4)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="cyra-glass-soft rounded-3xl p-5">
            <div className="mb-3 text-xs font-medium text-zinc-300">
              Archived Figure · Forest Plot Across Four Study Samples
            </div>
            <img
              src={bundle.task3a.figure}
              alt="Task 3A Forest Plot"
              className="mx-auto rounded-2xl bg-white p-2"
            />
          </div>
        </div>
      )}

      {/* TASK 3B */}
      {section === "task3b" && (
        <div className="space-y-6">
          <div className="cyra-glass rounded-3xl p-6 shadow-card space-y-4">
            <h3 className="text-lg font-medium text-zinc-100">
              Task 3B: Offline 6-Candidate Music Adaptation (HKU956)
            </h3>
            <p className="text-sm leading-relaxed text-zinc-400">
              Across 28 listeners with &ge;21 records (100 random 6-song draws per listener),
              picking by leave-one-listener-out predicted arousal captured 63.5% of oracle gain for
              calm and 59.9% for energize (at k = 0), versus 16.7% for valence uplift. Adding k =
              5–15 residual PCA personalization reduced arousal gains compared with audio-only.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="py-2 pr-3">Goal</th>
                    <th className="py-2 pr-3">k</th>
                    <th className="py-2 pr-3">Policy</th>
                    <th className="py-2 pr-3">Gain (pts)</th>
                    <th className="py-2 pr-3">Share of Oracle</th>
                    <th className="py-2 pr-3">Oracle (pts)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-zinc-200">
                  {bundle.task3b.adaptation_summary
                    .filter((r) => r.policy !== "random")
                    .map((row, idx) => (
                      <tr key={idx}>
                        <td className="py-2 pr-3 font-medium">{fmt(row.goal)}</td>
                        <td className="py-2 pr-3 tabular-nums">{fmt(row.k, 0)}</td>
                        <td className="py-2 pr-3">{fmt(row.policy)}</td>
                        <td className="py-2 pr-3 tabular-nums">{fmt(row.gain_pts)}</td>
                        <td className="py-2 pr-3 tabular-nums">{fmt(row.frac_of_oracle)}</td>
                        <td className="py-2 pr-3 tabular-nums">{fmt(row.oracle_pts)}</td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="cyra-glass-soft rounded-3xl p-5">
            <div className="mb-3 text-xs font-medium text-zinc-300">
              Archived Figure · Offline Adaptation Gain Across Calibration Sizes (k)
            </div>
            <img
              src={bundle.task3b.figure}
              alt="Task 3B Adaptation Figure"
              className="mx-auto rounded-2xl bg-white p-2"
            />
          </div>
        </div>
      )}

      {/* TASK 4 */}
      {section === "task4" && (
        <div className="space-y-6">
          <div className="cyra-glass rounded-3xl p-6 shadow-card space-y-5">
            <div>
              <h3 className="text-lg font-medium text-zinc-100">
                Task 4: Harm-Bounded Selective Adaptation (Cross-Conformal Risk Control)
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-zinc-400">
                Adapts only when margin_mean = score(picked) &minus; mean(candidates) &gt; &lambda;,
                where &lambda; is calibrated via leave-one-listener-out conformal risk control
                targeting harm rate &le; &rho; &times; h_g. At primary &rho; = 0.75, held-out harm
                dropped from 16.9% to 9.6% (energize) and 14.2% to 7.6% (calm), significantly
                outperforming matched-coverage random abstention (Holm p = 0.0008).
              </p>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-white/10 text-zinc-400">
                  <tr>
                    <th className="py-2 pr-3">Goal</th>
                    <th className="py-2 pr-3">rho</th>
                    <th className="py-2 pr-3">Target alpha</th>
                    <th className="py-2 pr-3">Coverage</th>
                    <th className="py-2 pr-3">Harm</th>
                    <th className="py-2 pr-3">Always Harm</th>
                    <th className="py-2 pr-3">Gain (pts)</th>
                    <th className="py-2 pr-3">Sel &minus; Rand</th>
                    <th className="py-2 pr-3">H1</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05] text-zinc-200">
                  {bundle.task4.primary_rho_grid.map((row, idx) => (
                    <tr
                      key={idx}
                      className={Number(row.rho) === 0.75 ? "bg-violet-500/10" : ""}
                    >
                      <td className="py-2 pr-3 font-medium capitalize">{fmt(row.goal)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.rho, 2)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.alpha)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.cover)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.harm)}</td>
                      <td className="py-2 pr-3 tabular-nums text-zinc-400">
                        {fmt(row.always_harm)}
                      </td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.gain)}</td>
                      <td className="py-2 pr-3 tabular-nums">{fmt(row.sel_minus_random)}</td>
                      <td className="py-2 pr-3">{fmt(row.H1_pass)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                <div className="mb-2 text-xs font-medium text-zinc-200">
                  Holm-Adjusted Planned Family (rho = 0.75)
                </div>
                <div className="space-y-1.5 text-xs text-zinc-300">
                  {bundle.task4.holm.map((r, i) => (
                    <div key={i} className="flex justify-between">
                      <span>{fmt(r.test)}</span>
                      <span className="tabular-nums text-zinc-400">
                        p = {fmt(r.p, 4)} · p_holm ={" "}
                        <strong className="text-zinc-100">{fmt(r.p_holm, 4)}</strong>
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl border border-white/[0.07] bg-white/[0.02] p-4">
                <div className="mb-2 text-xs font-medium text-zinc-200">
                  Repeated Negative Control (50 Permutations)
                </div>
                <div className="space-y-1.5 text-xs text-zinc-300">
                  {bundle.task4.negative_control.map((r, i) => (
                    <div key={i} className="flex justify-between">
                      <span className="capitalize">{fmt(r.goal)}</span>
                      <span className="tabular-nums text-zinc-400">
                        mean {fmt(r.mean_est)} · excl rate {fmt(r.ci_excludes_0_rate, 2)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="cyra-glass-soft rounded-3xl p-5">
            <div className="mb-3 text-xs font-medium text-zinc-300">
              Archived Figure · Risk-Coverage, Gain vs. Random Abstention &amp; Listener Heterogeneity
            </div>
            <img
              src={bundle.task4.figure}
              alt="Task 4 Selective Adaptation Figure"
              className="mx-auto rounded-2xl bg-white p-2"
            />
          </div>
        </div>
      )}

      {/* ARCHIVE HONESTY */}
      {section === "honesty" && (
        <div className="grid gap-6 md:grid-cols-2">
          <div className="cyra-glass rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-emerald-200">
              <CheckCircle2 className="h-4 w-4" />
              <span>What Runs Live &amp; Verified in CYRA</span>
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-zinc-300">
              {bundle.inventory.live_capabilities.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="text-emerald-400">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="border-t border-white/[0.07] pt-4 text-xs text-zinc-400">
              <div className="mb-1.5 flex items-center gap-1.5 font-medium text-zinc-300">
                <FileText className="h-3.5 w-3.5" /> Loaded Archive Artifacts
              </div>
              <p>
                {bundle.inventory.notebooks.length} notebooks · {bundle.inventory.csv_files.length}{" "}
                CSVs · {bundle.inventory.json_files.length} JSON · {bundle.inventory.figures.length}{" "}
                PNG figures
              </p>
            </div>
          </div>

          <div className="cyra-glass rounded-3xl p-6 space-y-4">
            <div className="flex items-center gap-2 text-sm font-medium text-amber-200">
              <AlertCircle className="h-4 w-4" />
              <span>Unavailable Artifacts &amp; Scope Boundaries</span>
            </div>
            <ul className="space-y-2.5 text-xs leading-relaxed text-zinc-300">
              {bundle.inventory.missing_for_live_audio_inference.map((item, idx) => (
                <li key={idx} className="flex gap-2">
                  <span className="text-amber-400">•</span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <div className="rounded-2xl border border-white/[0.06] bg-white/[0.02] p-4 text-[11px] leading-relaxed text-zinc-400">
              CYRA never claims real-time attention detection, automatic emotion diagnosis, mental
              health treatment, or a validated real-time closed loop. Task 3B and Task 4 are offline
              episodic evaluations on single noisy ratings ignoring order and carry-over effects.
            </div>
          </div>
        </div>
      )}
    </motion.section>
  );
}

