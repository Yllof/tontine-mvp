/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#0A0F1E',
        teal: {
        DEFAULT: '#00D4AA',
        dark: '#007F66',
        light: 'rgba(0,212,170,0.15)'
      }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif']
      },
      borderRadius: {
        '4xl': '32px'
      },
      backdropBlur: {
        glass: '20px'
      }
    }
  },
  plugins: []
};
