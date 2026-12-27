import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

/** @type {import('tailwindcss').Config} */
export default {
  content: [
    path.join(__dirname, "index.html"),
    path.join(__dirname, "src/**/*.{js,ts,jsx,tsx}"),
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', "Inter", "ui-sans-serif", "system-ui", "sans-serif"],
        serif: ['"Instrument Serif"', "Georgia", "serif"],
      },
      colors: {
        midnight: {
          950: "#07070C",
          900: "#0D0D17",
          850: "#121221",
          800: "#17172A",
        },
        aura: {
          violet: "#8B5CF6",
          indigo: "#6366F1",
          lilac: "#C4B5FD",
        },
      },
      boxShadow: {
        aura: "0 0 80px -20px rgba(139, 92, 246, 0.35)",
        card: "0 20px 60px -24px rgba(0, 0, 0, 0.7)",
      },
    },
  },
  plugins: [],
};
