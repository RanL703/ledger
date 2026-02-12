/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        term: {
          black: '#000000',
          bg: '#0a0a0a',
          card: '#0f0f0f',
          inset: '#080808',
          border: '#1a1a1a',
          'border-focus': '#2a2a2a',
          green: '#00ff88',
          amber: '#ffbe0b',
          red: '#ff3333',
          blue: '#4488ff',
          cyan: '#00e5ff',
          violet: '#9966ff',
        },
      },
      fontFamily: {
        mono: ['"IBM Plex Mono"', '"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'fade-in': 'fadeUp 0.4s ease-out both',
        'blink': 'blink 1s step-end infinite',
        'pulse-ring': 'pulse-ring 2s ease-out infinite',
      },
      borderRadius: {
        'none': '0px',
        'sm': '2px',
      },
    },
  },
  plugins: [],
};
