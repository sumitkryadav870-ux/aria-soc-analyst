/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        mono: ['JetBrains Mono', 'monospace'],
        display: ['Orbitron', 'sans-serif'],
      },
      colors: {
        cyber: {
          bg: '#000814',
          panel: '#000d1a',
          border: '#00aaff22',
          cyan: '#00d4ff',
          blue: '#0066ff',
          red: '#ff0040',
          orange: '#ff6600',
          yellow: '#ffaa00',
          green: '#00ff88',
        },
      },
      animation: {
        pulse_slow: 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        scan: 'scan 2s linear infinite',
        glow: 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        scan: {
          '0%': { transform: 'translateY(-100%)' },
          '100%': { transform: 'translateY(100%)' },
        },
        glow: {
          from: { boxShadow: '0 0 5px #00d4ff44, 0 0 10px #00d4ff22' },
          to: { boxShadow: '0 0 20px #00d4ff88, 0 0 40px #00d4ff44' },
        },
      },
    },
  },
  plugins: [],
}
