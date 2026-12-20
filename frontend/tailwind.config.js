/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        gallery: {
          canvas: '#FAF8F5',
          surface: '#FFFFFF',
          subtle: '#F3EFEA',
          border: '#E6DFD6',
          borderStrong: '#D3C9BC',
          ink: '#1C1917',
          muted: '#665F57',
          faint: '#8D857B',
          accent: '#9A4A33',
          accentHover: '#7E3A26',
          accentSoft: '#F6EAE5',
          sage: '#2E664B',
          sageSoft: '#EAF3EE',
          danger: '#A63333',
          dangerSoft: '#FBECEC',
        },
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'Cambria', '"Times New Roman"', 'serif'],
        sans: ['Inter', 'ui-sans-serif', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(28, 25, 23, 0.04), 0 4px 16px rgba(28, 25, 23, 0.04)',
        'card-hover': '0 4px 12px rgba(28, 25, 23, 0.06), 0 14px 32px rgba(28, 25, 23, 0.08)',
        modal: '0 24px 64px rgba(28, 25, 23, 0.18)',
      },
      animation: {
        'fade-in': 'fadeIn 0.25s ease-out',
        'slide-up': 'slideUp 0.25s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(8px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
      },
    },
  },
  plugins: [],
};
