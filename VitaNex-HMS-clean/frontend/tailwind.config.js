/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        vitanex: {
          50: '#F0F9FF',
          100: '#E0F2FE',
          200: '#BAE6FD',
          300: '#7DD3FC',
          400: '#38BDF8',
          500: '#0EA5E9', // Brand Primary Teal-Blue
          600: '#0284C7',
          700: '#0369A1',
          800: '#075985',
          900: '#0C4A6E',
        },
        navy: {
          700: '#263653',
          750: '#18243D',
          800: '#111C32', // Midnight Navy surface
          850: '#0D172B', // Dark navigation and panel surface
          900: '#080F20',
          950: '#040710',
        },
        teal: {
          500: '#14B8A6',
          600: '#0D9488',
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        'card': '0 2px 10px -2px rgba(11, 19, 43, 0.05), 0 1px 3px 0 rgba(11, 19, 43, 0.03)',
        'card-hover': '0 12px 25px -4px rgba(11, 19, 43, 0.08), 0 4px 8px -2px rgba(11, 19, 43, 0.04)',
      }
    },
  },
  plugins: [],
}
