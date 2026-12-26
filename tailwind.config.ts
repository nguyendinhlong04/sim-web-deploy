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
        accent: { DEFAULT: "#2557E6", dark: "#1B44BD" },
        ink: { DEFAULT: "#0B1015", 2: "#5B6472", 3: "#8A93A3" },
        page: "#FCFCFD",
        surface: "#FFFFFF",
        line: { DEFAULT: "#E6E9EE", soft: "#F0F2F5" },
        warn: "#B7791F",
        ok: "#1F8A5B",
        info: "#6D4FE0",
        danger: "#E4483B",
      },
      fontFamily: {
        sans: [
          "var(--font-geist-sans)",
          '"Noto Sans JP Variable"',
          "system-ui",
          "sans-serif",
        ],
        mono: ["var(--font-geist-mono)", "monospace"],
      },
      borderRadius: {
        card: "20px",
        input: "12px",
        badge: "99px",
      },
      boxShadow: {
        pop: "0 22px 48px -20px rgba(16,24,40,.25)",
      },
      maxWidth: {
        container: "1200px",
      },
      backgroundImage: {
        "gradient-radial": "radial-gradient(var(--tw-gradient-stops))",
        "gradient-conic":
          "conic-gradient(from 180deg at 50% 50%, var(--tw-gradient-stops))",
      },
    },
  },
  plugins: [require("@tailwindcss/typography")],
};
export default config;
