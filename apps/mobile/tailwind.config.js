/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: 'class',
  content: [
    './app/**/*.{js,jsx,ts,tsx}',
    './components/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        cream: '#FAF8F5',
        surface: '#FFFFFF',
        'surface-soft': '#F3EFEA',
        sand: '#E8E1D9',
        charcoal: '#1E1E24',
        'charcoal-muted': '#5C5B63',
        'charcoal-subtle': '#8B8992',
        terracotta: '#C86D6D',
        'terracotta-dark': '#B05959',
        'terracotta-soft': '#F6E6E6',
        sage: '#7A9E7E',
        'sage-dark': '#628466',
        'sage-soft': '#EAF2EB',
        'amber-soft': '#FBF3E4',
        'amber-text': '#9A6B2F',
        danger: '#B84A4A',
        'danger-soft': '#FBEAEA',
      },
    },
  },
  plugins: [],
};
