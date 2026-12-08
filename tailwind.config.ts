import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        papel: "rgb(var(--papel) / <alpha-value>)",
        tinta: "rgb(var(--tinta) / <alpha-value>)",
        musgo: "rgb(var(--musgo) / <alpha-value>)",
        suave: "rgb(var(--suave) / <alpha-value>)",
        alerta: "rgb(var(--alerta) / <alpha-value>)",
        linha: "rgb(var(--linha) / <alpha-value>)",
      },
      fontFamily: {
        serif: ["var(--font-serif)", "Georgia", "serif"],
        sans: ["var(--font-sans)", "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};

export default config;
