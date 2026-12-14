import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      maxWidth: {
        // Page content width: wider than Tailwind's 80rem so large screens are used.
        "7xl": "96rem",
      },
      colors: {
        brand: {
          ink: "#031b23",
          deep: "#06333f",
          ocean: "#0a4b56",
          mint: "#45e8c7",
        },
      },
      backgroundImage: {
        "brand-hero":
          "linear-gradient(to bottom right, #031b23, #06333f, #0a4b56)",
      },
      fontFamily: {
        sans: ["var(--font-inter)", "Inter", "sans-serif"],
        mono: ["var(--font-inter)", "Inter", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
