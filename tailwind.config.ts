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
        accent: { DEFAULT: "#1E63D0", dark: "#14337F" },
        ink: { DEFAULT: "#101B33", 2: "#5B6883", 3: "#717C92" },
        page: "#F4F6FB",
        surface: "#FFFFFF",
        line: { DEFAULT: "#DDE3F0", soft: "#EDF0F7" },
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
      // `scale` belongs to the press effect in globals.css.
      transitionProperty: {
        DEFAULT:
          "color, background-color, border-color, text-decoration-color, fill, stroke, opacity, box-shadow, transform, filter, backdrop-filter, scale",
        colors:
          "color, background-color, border-color, text-decoration-color, fill, stroke, scale",
        opacity: "opacity, scale",
        transform: "transform, scale",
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
