import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: ["class"],
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    container: {
      center: true,
      padding: "1.5rem",
      screens: { "2xl": "1440px" },
    },
    extend: {
      fontFamily: {
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
        display: ["var(--font-display)", "var(--font-sans)", "serif"],
        mono: ["var(--font-mono)", "ui-monospace", "monospace"],
      },
      colors: {
        border: "hsl(var(--border))",
        "border-strong": "hsl(var(--border-strong))",
        ring: "hsl(var(--ring))",
        background: "hsl(var(--background))",
        foreground: "hsl(var(--foreground))",
        "foreground-muted": "hsl(var(--foreground-muted))",
        surface: "hsl(var(--surface))",
        "surface-2": "hsl(var(--surface-2))",
        elevated: "hsl(var(--elevated))",
        muted: {
          DEFAULT: "hsl(var(--muted))",
          foreground: "hsl(var(--muted-foreground))",
        },
        accent: {
          DEFAULT: "hsl(var(--accent))",
          foreground: "hsl(var(--accent-foreground))",
        },
        primary: {
          DEFAULT: "hsl(var(--primary))",
          foreground: "hsl(var(--primary-foreground))",
        },
        aurora: {
          violet: "hsl(var(--aurora-violet))",
          indigo: "hsl(var(--aurora-indigo))",
          blue:   "hsl(var(--aurora-blue))",
          cyan:   "hsl(var(--aurora-cyan))",
          mint:   "hsl(var(--aurora-mint))",
          pink:   "hsl(var(--aurora-pink))",
          peach:  "hsl(var(--aurora-peach))",
          amber:  "hsl(var(--aurora-amber))",
          gold:   "hsl(var(--aurora-gold))",
        },
      },
      borderRadius: {
        sm: "var(--radius-sm)",
        md: "var(--radius-md)",
        lg: "var(--radius-lg)",
        xl: "var(--radius-xl)",
        "2xl": "var(--radius-2xl)",
        "3xl": "var(--radius-3xl)",
        "4xl": "var(--radius-4xl)",
      },
      boxShadow: {
        ambient: "var(--shadow-ambient)",
        glow: "var(--shadow-glow)",
        "glow-violet": "0 0 80px -10px hsl(var(--aurora-violet) / 0.55)",
        "glow-blue":   "0 0 80px -10px hsl(var(--aurora-blue) / 0.55)",
        "glow-pink":   "0 0 80px -10px hsl(var(--aurora-pink) / 0.55)",
        soft: "0 8px 36px -10px hsl(var(--foreground) / 0.10)",
        deep: "0 32px 80px -28px hsl(var(--foreground) / 0.30)",
        glass: "inset 0 1px 0 0 hsl(var(--foreground) / 0.05), 0 24px 60px -24px hsl(var(--foreground) / 0.18)",
        pop:   "0 12px 36px -8px hsl(var(--accent) / 0.35), inset 0 1px 0 0 rgba(255,255,255,0.15)",
      },
      backgroundImage: {
        "gradient-aurora":
          "linear-gradient(135deg, hsl(var(--aurora-violet)) 0%, hsl(var(--aurora-indigo)) 30%, hsl(var(--aurora-blue)) 60%, hsl(var(--aurora-pink)) 90%)",
        "gradient-aurora-warm":
          "linear-gradient(135deg, hsl(var(--aurora-pink)) 0%, hsl(var(--aurora-peach)) 50%, hsl(var(--aurora-gold)) 100%)",
        "gradient-aurora-cool":
          "linear-gradient(135deg, hsl(var(--aurora-violet)) 0%, hsl(var(--aurora-indigo)) 45%, hsl(var(--aurora-cyan)) 100%)",
        "gradient-mesh":
          "radial-gradient(at 18% 12%, hsl(var(--aurora-violet) / 0.45) 0px, transparent 50%), radial-gradient(at 82% 8%, hsl(var(--aurora-indigo) / 0.40) 0px, transparent 50%), radial-gradient(at 78% 82%, hsl(var(--aurora-pink) / 0.38) 0px, transparent 50%), radial-gradient(at 22% 88%, hsl(var(--aurora-blue) / 0.35) 0px, transparent 50%)",
        "gradient-text":
          "linear-gradient(120deg, hsl(var(--aurora-violet)), hsl(var(--aurora-blue)) 45%, hsl(var(--aurora-pink)) 90%)",
        "gradient-radial":
          "radial-gradient(circle at center, var(--tw-gradient-stops))",
        shimmer:
          "linear-gradient(110deg, transparent 30%, hsl(var(--foreground) / 0.10) 50%, transparent 70%)",
      },
      keyframes: {
        "fade-up": {
          "0%":   { opacity: "0", transform: "translateY(28px)", filter: "blur(8px)" },
          "100%": { opacity: "1", transform: "translateY(0)",    filter: "blur(0)" },
        },
        "float-y": {
          "0%, 100%": { transform: "translateY(0px)" },
          "50%":      { transform: "translateY(-14px)" },
        },
        "float-slow": {
          "0%, 100%": { transform: "translate3d(0,0,0)" },
          "50%":      { transform: "translate3d(0,-22px,0)" },
        },
        "aurora-shift": {
          "0%, 100%": { backgroundPosition: "0% 50%" },
          "50%":      { backgroundPosition: "100% 50%" },
        },
        "shimmer-x": {
          "0%":   { backgroundPosition: "-200% 0" },
          "100%": { backgroundPosition: "200% 0" },
        },
        "pulse-glow": {
          "0%, 100%": { opacity: "0.45", transform: "scale(1)" },
          "50%":      { opacity: "0.95", transform: "scale(1.05)" },
        },
        breathing: {
          "0%, 100%": { transform: "scale(1)",    opacity: "0.8" },
          "50%":      { transform: "scale(1.08)", opacity: "1"   },
        },
        "spin-slow": {
          "0%":   { transform: "rotate(0deg)" },
          "100%": { transform: "rotate(360deg)" },
        },
        scan: {
          "0%":   { transform: "translateY(-100%)", opacity: "0" },
          "20%":  { opacity: "1" },
          "80%":  { opacity: "1" },
          "100%": { transform: "translateY(100%)",  opacity: "0" },
        },
      },
      animation: {
        "fade-up": "fade-up 0.9s cubic-bezier(0.22, 1, 0.36, 1) both",
        "float-y": "float-y 6s ease-in-out infinite",
        "float-slow": "float-slow 12s ease-in-out infinite",
        "aurora-shift": "aurora-shift 16s ease infinite",
        "shimmer-x": "shimmer-x 2.4s linear infinite",
        "pulse-glow": "pulse-glow 4.5s ease-in-out infinite",
        breathing: "breathing 5.5s ease-in-out infinite",
        "spin-slow": "spin-slow 32s linear infinite",
        scan: "scan 4s ease-in-out infinite",
      },
      transitionTimingFunction: {
        "out-expo": "cubic-bezier(0.16, 1, 0.3, 1)",
        "out-quint": "cubic-bezier(0.22, 1, 0.36, 1)",
        "in-out-quart": "cubic-bezier(0.76, 0, 0.24, 1)",
        spring: "cubic-bezier(0.34, 1.56, 0.64, 1)",
      },
    },
  },
  plugins: [require("tailwindcss-animate")],
};

export default config;
