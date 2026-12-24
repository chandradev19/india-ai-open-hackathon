import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: "#06080F",
        navy: "#0C1222",
        surface: "#0F1629",
        card: "#151E35",
        accent: "#A3E635",
        cricket: "#22C55E",
        electric: "#38BDF8",
        silver: "#94A3B8",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "system-ui", "sans-serif"],
        heading: ["var(--font-manrope)", "Manrope", "system-ui", "sans-serif"],
        score: ["var(--font-space-grotesk)", "Space Grotesk", "system-ui", "sans-serif"],
      },
      boxShadow: {
        lime: "0 0 32px -8px rgba(163, 230, 53, 0.35)",
        navy: "0 20px 60px -20px rgba(0, 0, 0, 0.75)",
      },
    },
  },
  plugins: [],
};

export default config;
