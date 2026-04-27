/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './src/views/**/*.njk',
    './src/views/**/*.html',
    './public/js/**/*.js',
    // Pull classes from the legacy HTML files too — we mirror their design 1:1.
    '../landing-page.html',
    '../repo-catalog.html',
  ],
  theme: {
    extend: {
      colors: {
        dark: '#0B1120',
        darker: '#060913',
        neon: '#10B981',
        accent: '#3B82F6',
        danger: '#EF4444',
        warning: '#F59E0B',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['Fira Code', 'monospace'],
      },
    },
  },
  plugins: [],
};
