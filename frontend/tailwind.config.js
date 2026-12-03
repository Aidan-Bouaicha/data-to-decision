/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        eco: {
          50: '#f2fbf5',
          100: '#e1f7e9',
          200: '#c5eed4',
          300: '#98dfb3',
          400: '#64c68d',
          500: '#3ba96c',
          600: '#2a8b54',
          700: '#236e44',
          800: '#1e5838', // Néotoa signature forest green
          900: '#1a4830',
          950: '#0b281a',
        }
      }
    },
  },
  plugins: [],
}
