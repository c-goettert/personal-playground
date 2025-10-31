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
          50: '#e6f5f5',
          100: '#b3e0e0',
          200: '#80cccc',
          300: '#4db8b8',
          400: '#1aa3a3',
          500: '#369898', // Primary color
          600: '#2d7a7a',
          700: '#245c5c',
          800: '#1b3e3e',
          900: '#122020',
        },
      },
    },
  },
  plugins: [],
}

