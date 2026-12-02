import type { Config } from "tailwindcss";

export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#F4F7F9",
          100: "#DDE4EB",
          600: "#2A8C82",
          700: "#1B5E8A",
          800: "#1E293B",
        },
      },
    },
  },
  plugins: [],
} satisfies Config;
