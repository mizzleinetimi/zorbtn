/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'sans-serif'],
      },
      colors: {
        primary: '#00FFE5',
        secondary: '#FF006E',
        accent: '#FFE500',
        dark: '#0A0C10',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 5px rgba(0, 255, 229, 0.2)' },
          '100%': { boxShadow: '0 0 20px rgba(0, 255, 229, 0.6)' },
        },
      },
    },
  },
  plugins: [],
};