/** @type {import('tailwindcss').Config} */
// Cokelat espresso, krem, dan hijau daun. Emas hanya untuk "menunggu", bata hanya untuk masalah.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F4EEE4",
        surface: "#FFFDF9",
        sunk: "#EAE1D3",
        line: "#DDD1BF",
        ink: "#2B211A",
        muted: "#6B5D50",
        espresso: "#2B1F18",
        leaf: { DEFAULT: "#2A634A", soft: "#DCEBE1" },
        gold: { DEFAULT: "#7A4B08", soft: "#FBEFD3" },
        brick: { DEFAULT: "#A23825", soft: "#F9E4DE" },
      },
      fontFamily: { sans: ['"Plus Jakarta Sans Variable"', "system-ui", "sans-serif"] },
    },
  },
  plugins: [],
};
