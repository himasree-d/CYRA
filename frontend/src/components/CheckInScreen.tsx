import { motion } from "framer-motion";
import { ArrowLeft, ArrowRight, Info } from "lucide-react";
import { MoodPad } from "./MoodPad";

interface CheckInScreenProps {
  valence: number;
  arousal: number;
  onChange: (valence: number, arousal: number) => void;
  onBack: () => void;
  onNext: () => void;
}

export function CheckInScreen({
  valence,
  arousal,
  onChange,
  onBack,
  onNext,
}: CheckInScreenProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
      className="mx-auto max-w-4xl space-y-8 py-4"
    >
      <div className="space-y-2">
        <p className="text-[11px] font-medium uppercase tracking-[0.22em] text-violet-300/80">
          Emotional Check-In
        </p>
        <h2 className="font-serif text-3xl text-zinc-50 sm:text-4xl">
          How are you arriving right now?
        </h2>
        <p className="max-w-2xl text-sm leading-relaxed text-zinc-400">
          Place yourself on the two dimensions below: how pleasant or heavy the moment feels, and
          how much energy is present.
        </p>
      </div>

      <div className="cyra-glass rounded-3xl p-6 sm:p-9 shadow-card">
        <MoodPad valence={valence} arousal={arousal} onChange={onChange} />

        <div className="mt-7 flex items-start gap-2.5 rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3 text-xs text-zinc-400">
          <Info className="mt-0.5 h-4 w-4 shrink-0 text-violet-300/80" />
          <span>
            This is a self-reported check-in. CYRA does not infer emotion from facial expressions,
            voice, or sensors, and does not detect attention in real time.
          </span>
        </div>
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
          onClick={onNext}
          className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-7 py-3 text-sm font-medium text-white shadow-[0_10px_30px_-8px_rgba(139,92,246,0.6)] transition-all hover:brightness-110"
        >
          <span>Choose an intention</span>
          <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </motion.section>
  );
}

