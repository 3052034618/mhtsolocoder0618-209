/** @type {import('tailwindcss').Config} */

export default {
  darkMode: "class",
  content: ["./index.html", "./src/**/*.{js,ts,jsx,tsx}"],
  theme: {
    container: {
      center: true,
    },
    extend: {
      colors: {
        primary: {
          50: '#e6f0f0',
          100: '#b3d4d4',
          200: '#80b8b9',
          300: '#4d9c9e',
          400: '#267f82',
          500: '#0F3D3E',
          600: '#0d3536',
          700: '#0a2c2d',
          800: '#082324',
          900: '#051a1b',
        },
        gold: {
          50: '#fbf5e7',
          100: '#f4e4bd',
          200: '#ecd394',
          300: '#e5c26a',
          400: '#ddb141',
          500: '#D4A84B',
          600: '#a68235',
          700: '#796128',
          800: '#4d411a',
          900: '#20200d',
        },
        status: {
          idle: '#81B29A',
          inuse: '#E07A5F',
          reserved: '#3D5A80',
          maintenance: '#6B7280',
        }
      },
      fontFamily: {
        sans: ['"Noto Sans SC"', '"Source Han Sans SC"', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
      boxShadow: {
        'glow-idle': '0 0 20px rgba(129, 178, 154, 0.4)',
        'glow-inuse': '0 0 20px rgba(224, 122, 95, 0.5)',
        'glow-reserved': '0 0 20px rgba(61, 90, 128, 0.4)',
        'glow-gold': '0 0 24px rgba(212, 168, 75, 0.5)',
        'card': '0 4px 24px -4px rgba(15, 61, 62, 0.12)',
      },
      animation: {
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'glow': 'glow 2s ease-in-out infinite alternate',
        'slide-down': 'slideDown 0.3s ease-out',
        'fade-in': 'fadeIn 0.25s ease-out',
      },
      keyframes: {
        glow: {
          '0%': { boxShadow: '0 0 12px rgba(224, 122, 95, 0.35)' },
          '100%': { boxShadow: '0 0 28px rgba(224, 122, 95, 0.7)' },
        },
        slideDown: {
          '0%': { transform: 'translateY(-20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
      },
    },
  },
  plugins: [],
};
