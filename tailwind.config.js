/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  // Le thème suit le bouton clair/sombre de l'appli (classe « dark » sur <html>), pas celui de Windows
  darkMode: 'class',
  theme: {
    extend: {},
  },
  plugins: [],
}
