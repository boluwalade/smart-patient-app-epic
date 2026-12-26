/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{svelte,js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#f3f6f6',
        ink: '#12262b',
        muted: '#52666b',
        line: '#dbe3e3',
        brand: { DEFAULT: '#0b5563', dark: '#083f4a', soft: '#e1eff0' },
      },
    },
  },
  plugins: [],
}
