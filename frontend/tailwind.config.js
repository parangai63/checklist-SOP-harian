/** @type {import('tailwindcss').Config} */
// Tema kaca yang sama dengan Yantos Roastery. Cokelat (accent) untuk tombol, menu, pilihan, dan tautan.
// Hijau hanya untuk "selesai/aman", emas hanya untuk "menunggu", bata hanya untuk masalah.
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        paper: "#F3EBE2",
        surface: "#FFFFFF",
        sunk: "#EBDED0",
        line: "#DECDBC",
        ink: "#241A14",
        muted: "#5C4D40",
        espresso: "#2B1F18",
        accent: { DEFAULT: "#6B3A1F", light: "#9A5A34", soft: "#F0DCCB" },
        leaf: { DEFAULT: "#2A634A", soft: "#DCEBE1" },
        gold: { DEFAULT: "#7A4B08", soft: "#FBEFD3" },
        brick: { DEFAULT: "#A23825", soft: "#F9E4DE" },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Variable"', "system-ui", "sans-serif"],
        display: ['"Bricolage Grotesque Variable"', "system-ui", "sans-serif"],
      },
    },
  },
  plugins: [],
};
