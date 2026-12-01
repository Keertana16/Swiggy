/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          orange: '#FC8019',
          orangeDark: '#E36B09',
          navy: '#172337',
          bg: '#FFF9F3',
          green: '#16A34A',
          amber: '#F59E0B',
          text: '#202124',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        display: ['Poppins', 'Inter', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 20px -2px rgba(23, 35, 55, 0.06)',
        card: '0 10px 30px -5px rgba(23, 35, 55, 0.08)',
      },
    },
  },
  plugins: [],
};
