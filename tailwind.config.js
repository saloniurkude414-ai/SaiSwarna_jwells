/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    "./public/**/*.html",
    "./public/js/**/*.js",
    "./src/utils/**/*.js"
  ],
  theme: {
    extend: {
      colors: {
        maroon: {
          950: '#24050A',
          900: '#32070E',
          800: '#4A0E17',
          700: '#641521',
          600: '#7D1E2C',
          500: '#9B2A3A',
          100: '#F5E6E8',
          50: '#FBF3F4'
        },
        gold: {
          900: '#5C400D',
          800: '#7E5A17',
          700: '#9A7222',
          600: '#B5892E',
          500: '#C89B3C',
          400: '#DCBA66',
          300: '#E8CD84',
          200: '#F2E0AC',
          100: '#F8EED0',
          50: '#FCF8EC'
        },
        ivory: {
          DEFAULT: '#FAF6EE',
          pure: '#FFFDF8',
          warm: '#F4EDE0',
          sand: '#EAE0CE',
          border: '#E1D4BC'
        },
        ink: {
          DEFAULT: '#2A1F1A',
          muted: '#66564E',
          soft: '#8A786D'
        }
      },
      fontFamily: {
        display: ['"Cormorant Garamond"', '"Playfair Display"', 'Georgia', 'serif'],
        serif: ['"Playfair Display"', '"Cormorant Garamond"', 'Georgia', 'serif'],
        sans: ['"Plus Jakarta Sans"', 'system-ui', '-apple-system', 'sans-serif']
      },
      boxShadow: {
        royal: '0 20px 50px -20px rgba(50, 7, 14, 0.25)',
        gold: '0 12px 32px -12px rgba(200, 155, 60, 0.35)',
        card: '0 8px 30px -15px rgba(42, 31, 26, 0.14)'
      },
      backgroundImage: {
        'gold-gradient': 'linear-gradient(135deg, #F0D68A 0%, #C89B3C 48%, #9A7222 100%)',
        'maroon-gradient': 'linear-gradient(135deg, #4A0E17 0%, #32070E 65%, #24050A 100%)'
      }
    }
  },
  plugins: []
};
