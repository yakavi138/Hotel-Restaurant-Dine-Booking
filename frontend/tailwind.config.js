/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#fdf8f6',
          100: '#f2e8e5',
          200: '#e5d0cb',
          300: '#d1b0a8',
          400: '#b7877c',
          500: '#9e6256',
          600: '#8c5247',
          700: '#754137',
          800: '#61362e',
          900: '#522f29',
          950: '#2c1613',
        },
      },
    },
  },
  plugins: [],
}
