/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/renderer/**/*.{html,js,ts,jsx,tsx}",
    "./src/renderer/*.{html,js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        cyber: {
          void: '#0F0D00',
          dark: '#1A1700',
          panel: '#1A1705',
          surface: '#242010',
          border: '#3A3410',
          yellow: '#FCEE0A',
          cyan: '#00F0FF',
          pink: '#FF2A6D',
          green: '#00FF9F',
          red: '#FF0040',
          purple: '#3A0A4D',
        }
      },
      fontFamily: {
        cyber: ['Orbitron', 'sans-serif'],
        rajdhani: ['Rajdhani', 'sans-serif'],
        mono: ['Share Tech Mono', 'monospace'],
      }
    },
  },
  plugins: [],
};
