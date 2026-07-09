/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class', // Support dark mode
  theme: {
    extend: {
      colors: {
        // Custom premium dark color palette
        dark: {
          bg: '#0B0F19',
          card: '#161B26',
          border: '#242C3F',
          text: '#F3F4F6',
          muted: '#9CA3AF'
        },
        primary: {
          50: '#F3F4FF',
          100: '#E6E8FF',
          200: '#C2C7FF',
          300: '#9EA6FF',
          400: '#5A66FF',
          500: '#6366F1', // Indigo accent
          600: '#4F46E5',
          700: '#3730A3',
          800: '#312E81',
          900: '#1E1B4B'
        }
      }
    },
  },
  plugins: [],
}
