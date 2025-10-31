/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./client/src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        primary: {
          50: '#e8f6f6',
          100: '#c4e9e9',
          200: '#9ddbdb',
          300: '#75cdcd',
          400: '#52bebe',
          500: '#369898', // Primary color (Logo green)
          600: '#2d7a7a',
          700: '#245c5c',
          800: '#1b3e3e',
          900: '#122020',
          DEFAULT: '#369898', // Default primary color
        },
      },
    },
  },
  plugins: [],
}

