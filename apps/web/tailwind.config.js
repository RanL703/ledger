/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        obsidian: {
          50:  '#f0f0f5',
          100: '#c0c0d5',
          200: '#94a3b8',
          300: '#64748b',
          400: '#475569',
          500: '#1e293b',
          600: '#0f1117',
          700: '#0c0d12',
          800: '#050507',
        },
        violet: {
          glow: 'rgba(124, 58, 237, 0.15)',
        },
        cyan: {
          glow: 'rgba(6, 182, 212, 0.15)',
        },
      },
      fontFamily: {
        display: ['"Space Grotesk"', 'system-ui', 'sans-serif'],
        body:    ['"Outfit"', 'system-ui', 'sans-serif'],
        mono:    ['"JetBrains Mono"', 'monospace'],
      },
      animation: {
        'fade-in':    'fadeInUp 0.5s ease-out both',
        'glow-pulse': 'glowPulse 2s ease-in-out infinite',
        'shimmer':    'shimmer 2s linear infinite',
      },
      borderRadius: {
        '2xl': '16px',
        '3xl': '24px',
      },
    },
  },
  plugins: [],
};
