import type { Config } from "tailwindcss";

const FORMAL_FONT_STACK = [
  "'Segoe UI'",
  "'Inter'",
  "system-ui",
  "-apple-system",
  "BlinkMacSystemFont",
  "Roboto",
  "'Helvetica Neue'",
  "Arial",
  "sans-serif",
];

const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      fontFamily: {
        heading: FORMAL_FONT_STACK,
        body: FORMAL_FONT_STACK,
        mono: FORMAL_FONT_STACK, // Uniform formal typography across the entire site
      },
      colors: {
        rb: {
          navy: "#0B1F4D",
          "navy-deep": "#071535",
          royal: "#17377A",
          "royal-soft": "#EBF0F8",
          border: "#CBD5E1",
          ink: "#0F172A",
          muted: "#475569",
          white: "#FFFFFF",
          surface: "#F8FAFC",
        },
      },
      boxShadow: {
        card: "0 10px 30px -10px rgba(7, 21, 53, 0.28)",
        nav: "0 4px 20px -4px rgba(7, 21, 53, 0.3)",
      },
      keyframes: {
        fadeIn: {
          "0%": { opacity: "0", transform: "translateY(4px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
      },
      animation: {
        "fade-in": "fadeIn 0.2s ease-out",
      },
    },
  },
  plugins: [],
};

export default config;
