import { motion } from "framer-motion";

interface AmbientBackgroundProps {
  valence: number;
  arousal: number;
}

export function AmbientBackground({ valence, arousal }: AmbientBackgroundProps) {
  // Subtle shift between cool indigo (calm/low arousal) and luminous violet-magenta (high arousal/high valence)
  const primaryOpacity = 0.16 + arousal * 0.14;
  const secondaryOpacity = 0.12 + valence * 0.12;
  const primaryColor =
    arousal > 0.6
      ? "rgba(139, 92, 246, 0.42)"
      : valence > 0.55
        ? "rgba(99, 102, 241, 0.36)"
        : "rgba(79, 70, 229, 0.30)";

  return (
    <div className="pointer-events-none fixed inset-0 overflow-hidden z-0">
      <div className="absolute inset-0 bg-[#07070C]" />
      <motion.div
        animate={{
          opacity: primaryOpacity,
          scale: 0.95 + arousal * 0.16,
          x: (valence - 0.5) * 60,
          y: (0.5 - arousal) * 40,
        }}
        transition={{ duration: 1.4, ease: "easeOut" }}
        style={{
          background: `radial-gradient(circle at center, ${primaryColor} 0%, rgba(15, 15, 28, 0) 68%)`,
        }}
        className="absolute -top-40 left-1/2 -translate-x-1/2 h-[640px] w-[640px] rounded-full blur-3xl"
      />
      <motion.div
        animate={{
          opacity: secondaryOpacity,
          x: (0.5 - valence) * 45,
        }}
        transition={{ duration: 1.6, ease: "easeOut" }}
        style={{
          background:
            "radial-gradient(circle at center, rgba(167, 139, 250, 0.24) 0%, rgba(12, 12, 22, 0) 70%)",
        }}
        className="absolute -bottom-56 right-[-10%] h-[520px] w-[520px] rounded-full blur-3xl"
      />
      <div
        className="absolute inset-0 opacity-[0.028]"
        style={{
          backgroundImage:
            "radial-gradient(rgba(255,255,255,0.6) 0.7px, transparent 0.7px)",
          backgroundSize: "24px 24px",
        }}
      />
    </div>
  );
}

