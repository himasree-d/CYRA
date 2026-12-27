import { motion } from "framer-motion";
import { ArrowRight } from "lucide-react";

interface WelcomeScreenProps {
  onStart: () => void;
  onOpenResearch: () => void;
}

export function WelcomeScreen({ onStart, onOpenResearch }: WelcomeScreenProps) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -12 }}
      transition={{ duration: 0.45, ease: "easeOut" }}
      className="mx-auto flex min-h-[76vh] max-w-2xl flex-col items-center justify-center px-4 text-center"
    >
      {/* Subtle breathing aura orb */}
      <motion.div
        animate={{ scale: [1, 1.07, 1], opacity: [0.7, 0.95, 0.7] }}
        transition={{ duration: 6, repeat: Infinity, ease: "easeInOut" }}
        className="mb-10 flex h-20 w-20 items-center justify-center rounded-full bg-gradient-to-br from-violet-500/25 via-indigo-500/15 to-transparent ring-1 ring-violet-300/25 shadow-aura"
      >
        <div className="h-6 w-6 rounded-full bg-gradient-to-tr from-violet-300 to-indigo-200 opacity-85 blur-[1px]" />
      </motion.div>

      <p className="mb-4 text-[11px] font-medium uppercase tracking-[0.28em] text-violet-300/80">
        Selective Music Companion
      </p>

      <h1 className="font-serif text-5xl leading-[1.08] tracking-tight text-zinc-50 sm:text-6xl">
        Music that meets your moment.
      </h1>

      <p className="mt-6 max-w-lg text-base leading-relaxed text-zinc-400 sm:text-lg">
        Explore how music connects with how you feel, what you want from your moment, and how you
        respond.
      </p>

      <div className="mt-10 flex flex-col items-center gap-4 sm:flex-row">
        <button
          onClick={onStart}
          className="group inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-violet-500 to-indigo-500 px-8 py-3.5 text-sm font-medium text-white shadow-[0_12px_36px_-10px_rgba(139,92,246,0.7)] transition-all duration-200 hover:brightness-110 active:scale-[0.98]"
        >
          <span>Begin a session</span>
          <ArrowRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
        </button>

        <button
          onClick={onOpenResearch}
          className="rounded-full border border-white/10 bg-white/[0.03] px-6 py-3.5 text-sm font-medium text-zinc-300 transition-colors hover:border-violet-400/30 hover:text-white"
        >
          Explore the research
        </button>
      </div>

      <p className="mt-14 max-w-md text-xs leading-relaxed text-zinc-500">
        CYRA pairs self-reported check-ins with harm-bounded selective adaptation — choosing when to
        recommend and when to hold back.
      </p>
    </motion.section>
  );
}

