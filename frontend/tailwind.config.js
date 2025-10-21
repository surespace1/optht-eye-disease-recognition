module.exports = {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  corePlugins: {
    preflight: false,
    float: false
  },
  important: false,
  theme: {
    fontFamily: {
      sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      display: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      body: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
    },
    extend: {
      colors: {
        primary: {
          50: '#f0f7ff',
          100: '#e0effe',
          200: '#b9d6fd',
          300: '#7db4fc',
          400: '#3d8bf7',
          500: '#0d6efd',
          600: '#0a58ca',
          700: '#084298',
          800: '#052c65',
          900: '#031633',
          DEFAULT: '#0d6efd'
        },
        gray: {
          50: '#f8f9fa',
          100: '#e9ecef',
          200: '#dee2e6',
          300: '#ced4da',
          400: '#adb5bd',
          500: '#6c757d',
          600: '#495057',
          700: '#343a40',
          800: '#212529',
          900: '#1a1e21'
        },
        success: {
          DEFAULT: '#10b981',
          light: '#d1fae5'
        },
        warning: {
          DEFAULT: '#f59e0b',
          light: '#fef3c7'
        },
        error: {
          DEFAULT: '#ef4444',
          light: '#fee2e2'
        },
        hero: {
          bg: 'var(--hero-bg)',
          text: 'var(--hero-text)'
        }
      },
      zIndex: {
        'hero': '10',
        'navbar': '20',
        'dropdown': '30',
        'modal': '40',
        'toast': '50'
      },
      spacing: {
        '3.5': '0.875rem',
        '4.5': '1.125rem',
        '18': '4.5rem'
      },
      borderRadius: {
        DEFAULT: '0.75rem',
        'xl': '0.75rem',
        '2xl': '1rem'
      },
      animation: {
        'fade-in': 'fadeIn 1s ease-out',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
}
