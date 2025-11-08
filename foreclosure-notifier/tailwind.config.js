import forms from '@tailwindcss/forms';

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    "./index.html",
    "./client/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          DEFAULT: '#136dec',
          50: '#e6f0ff',
          100: '#c9dcff',
          200: '#a0c4ff',
          300: '#77aaff',
          400: '#4f8fff',
          500: '#136dec',
          600: '#0f54be',
          700: '#0b3e8f',
          800: '#072960',
          900: '#041430',
        },
        background: {
          light: '#f6f7f8',
          dark: '#101822',
        },
      },
      fontFamily: {
        sans: ['"Work Sans"', '"Noto Sans"', 'system-ui', 'sans-serif'],
        display: ['"Work Sans"', '"Noto Sans"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        DEFAULT: '0.25rem',
        lg: '0.5rem',
        xl: '0.75rem',
        full: '9999px',
      },
      boxShadow: {
        'card': '0 20px 50px -20px rgba(15, 53, 91, 0.25)',
      },
    },
  },
  plugins: [forms],
}

