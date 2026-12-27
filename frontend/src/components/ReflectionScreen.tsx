import { useState } from "react";
import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, CheckCircle2, ExternalLink, Star } from "lucide-react";
import type { SessionRecord } from "../types/cyra";
import { MoodPad, describeMood } from "./MoodPad";

interface ReflectionScreenProps {
  session: SessionRecord;
  playedTrackTitle: string | null;
  playedTrackArtist: string | null;
  playedTrackUrl?: string | null;
  submitting: boolean;
  completedSession: SessionRecord | null;
  onBack: () => void;
  onSubmit: (payload: {
    post_valence: number;
    post_arousal: number;
    fit_rating: number;
    reflection_note: string;
  }) => void;
  onOpenJournal: () => void;
  onNewSession: () => void;
}

export function ReflectionScreen({
  session,
  playedTrackTitle,
  playedTrackArtist,
  playedTrackUrl,
  submitting,
  completedSession,
  onBack,
  onSubmit,
  onOpenJournal,
  onNewSession,
}: ReflectionScreenProps) {
  const [postValence, setPostValence] = useState<number>(session.pre_valence);
  const [postArousal, setPostArousal] = useState<number>(session.pre_arousal);
  const [fitRating, setFitRating] = useState<number>(4);
  const [note, setNote] = useState<string>("");

  if (completedSession) {
    const dv = Math.round((completedSession.delta_valence ?? 0) * 100);
    const da = Math.round((completedSession.delta_arousal ?? 0) * 100);

    return (
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        className="mx-auto max-w-3xl space-y-8 py-6"
      >
        <div className="cyra-glass rounded-3xl p-8 shadow-card text-center">
          <div className="mx-auto mb-5 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-500/15 text-emerald-300 ring-1 ring-emerald-400/30">
            <CheckCircle2 className="h-7 w-7" />
          </div>
          <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-violet-300/80">
            Session Saved to Journal
          </p>
          <h2 className="mt-2 font-serif text-3xl text-zinc-50 sm:text-4xl">
            Your reflection has been recorded.
          </h2>
          <p className="mt-3 text-sm text-zinc-400">
            {completedSession.played_track_title
              ? `Listened to ${completedSession.played_track_title}${completedSession.played_track_artist ? ` · ${completedSession.played_track_artist}` : ""}`
              : "Completed without music intervention (abstention)"}
          </p>

          <div className="mt-8 grid gap-4 sm:grid-cols-2 text-left">
            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-5">
              <div className="text-xs text-zinc-500">Pleasantness Shift</div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-2xl font-semibold tabular-nums text-zinc-100">
                  {dv >= 0 ? `+${dv}` : dv}%
                </span>
                <span className="text-xs text-zinc-400">
                  ({Math.round(completedSession.pre_valence * 100)}% →{" "}
                  {Math.round((completedSession.post_valence ?? 0) * 100)}%)
                </span>
              </div>
            </div>

            <div className="rounded-2xl border border-white/[0.07] bg-white/[0.03] p-5">
              <div className="text-xs text-zinc-500">Energy Shift</div>
              <div className="mt-1.5 flex items-baseline gap-2">
                <span className="text-2xl font-semibold tabular-nums text-zinc-100">
                  {da >= 0 ? `+${da}` : da}%
                </span>
                <span className="text-xs text-zinc-400">
                  ({Math.round(completedSession.pre_arousal * 100)}% →{" "}
                  {Math.round((completedSession.post_arousal ?? 0) * 100)}%)
                </span>
              </div>
            </div>
          </div>

          {completedSession.reflection_note && (
            <blockquote className="mt-6 rounded-2xl border border-white/[0.06] bg-black/20 px-5 py-4 text-sm italic text-zinc-300">
              &ldquo;{completedSession.reflection_note}&rdquo;
            </blockquote>
          )}

          <div className="mt-8 flex flex-col items-center justify-center gap-3 sm:flex-row">
            <button
              onClick={onOpenJournal}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-7 py-3 text-sm font-medium text-white shadow-[0_10px_30px_-8px_rgba(139,92,246,0.6)] hover:brightness-110"
            >
              <span>Open Session Journal</span>
              <ArrowRight className="h-4 w-4" />
            </button>
            <button
              onClick={onNewSession}
              className="rounded-full border border-white/10 bg-white/[0.04] px-6 py-3 text-sm font-medium text-zinc-200 hover:border-white/25 hover:text-white"
            >
              Begin another session
            </button>
          </div>
        </div>
      </motion.section>
    );
  }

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
          Post-Listening Reflection
        </p>
        <h2 className="font-serif text-3xl text-zinc-50 sm:text-4xl">
          How do you feel now?
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
          {playedTrackTitle
            ? `After listening to ${playedTrackTitle}${playedTrackArtist ? ` by ${playedTrackArtist}` : ""}, check in again to track how your state shifted.`
            : "After choosing to hold back from music intervention, check in with how you feel right now."}
          {playedTrackUrl && (
            <>
              {" "}
              <a
                href={playedTrackUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 text-violet-300 hover:underline"
              >
                <span>Open on YouTube</span>
                <ExternalLink className="h-3 w-3" />
              </a>
            </>
          )}
        </p>
      </div>

      <div className="cyra-glass rounded-3xl p-6 sm:p-8 shadow-card space-y-8">
        <MoodPad
          valence={postValence}
          arousal={postArousal}
          onChange={(v, a) => {
            setPostValence(v);
            setPostArousal(a);
          }}
        />

        <div className="grid gap-6 border-t border-white/[0.07] pt-6 md:grid-cols-2">
          <div>
            <label className="block text-sm font-medium text-zinc-200">
              How well did this outcome fit the moment?
            </label>
            <p className="mt-1 text-xs text-zinc-500">
              Starting check-in was {describeMood(session.pre_valence, session.pre_arousal).toLowerCase()}.
            </p>
            <div className="mt-3 flex items-center gap-2">
              {[1, 2, 3, 4, 5].map((rating) => (
                <button
                  key={rating}
                  type="button"
                  onClick={() => setFitRating(rating)}
                  className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-all ${
                    fitRating >= rating
                      ? "border-violet-400/50 bg-violet-500/20 text-violet-200"
                      : "border-white/10 bg-white/[0.03] text-zinc-500 hover:text-zinc-300"
                  }`}
                  aria-label={`Rate ${rating} out of 5`}
                >
                  <Star className={`h-4 w-4 ${fitRating >= rating ? "fill-violet-300" : ""}`} />
                </button>
              ))}
              <span className="ml-2 text-xs text-zinc-400">{fitRating} / 5</span>
            </div>
          </div>

          <div>
            <label htmlFor="reflection-note" className="block text-sm font-medium text-zinc-200">
              Reflection note <span className="text-zinc-500 font-normal">(optional)</span>
            </label>
            <textarea
              id="reflection-note"
              rows={3}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              placeholder="What shifted, or what felt helpful or unhelpful?"
              className="mt-2.5 w-full rounded-2xl border border-white/10 bg-[#0B0B14] px-4 py-3 text-sm text-zinc-100 placeholder:text-zinc-600 focus:border-violet-400/50 focus:outline-none"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2">
        <button
          onClick={onBack}
          className="inline-flex items-center gap-2 rounded-full px-4 py-2.5 text-sm text-zinc-400 transition-colors hover:text-zinc-100"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to selection</span>
        </button>

        <button
          disabled={submitting}
          onClick={() =>
            onSubmit({
              post_valence: postValence,
              post_arousal: postArousal,
              fit_rating: fitRating,
              reflection_note: note.trim(),
            })
          }
          className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-7 py-3 text-sm font-medium text-white shadow-[0_10px_30px_-8px_rgba(139,92,246,0.6)] transition-all hover:brightness-110 disabled:opacity-60"
        >
          <span>{submitting ? "Saving..." : "Complete & save reflection"}</span>
        </button>
      </div>
    </motion.section>
  );
}

