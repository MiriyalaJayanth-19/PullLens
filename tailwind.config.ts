/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{ts,tsx}', './src/popup/index.html'],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        // GitHub Canvas colors
        canvas: {
          default: '#ffffff',
          overlay: '#ffffff',
          inset: '#f6f8fa',
          subtle: '#f6f8fa',
        },
        // GitHub Foreground
        fg: {
          default: '#1f2328',
          muted: '#636c76',
          subtle: '#6e7781',
          onEmphasis: '#ffffff',
        },
        // GitHub Border
        border: {
          default: '#d0d7de',
          muted: '#d8dee4',
          subtle: '#eaeef2',
        },
        // GitHub Accent
        accent: {
          fg: '#0969da',
          emphasis: '#0969da',
          muted: 'rgba(84, 174, 255, 0.4)',
          subtle: '#ddf4ff',
        },
        // GitHub Success
        success: {
          fg: '#1a7f37',
          emphasis: '#1f883d',
          muted: 'rgba(74, 194, 107, 0.4)',
          subtle: '#dafbe1',
        },
        // GitHub Attention
        attention: {
          fg: '#9a6700',
          emphasis: '#bf8700',
          muted: 'rgba(212, 167, 44, 0.4)',
          subtle: '#fff8c5',
        },
        // GitHub Danger
        danger: {
          fg: '#d1242f',
          emphasis: '#cf222e',
          muted: 'rgba(255, 129, 130, 0.4)',
          subtle: '#ffebe9',
        },
        // GitHub Severe
        severe: {
          fg: '#bc4c00',
          emphasis: '#bc4c00',
          muted: 'rgba(255, 129, 130, 0.4)',
          subtle: '#fff1e5',
        },
        // Dark theme
        dark: {
          canvas: {
            default: '#0d1117',
            overlay: '#161b22',
            inset: '#010409',
            subtle: '#161b22',
          },
          fg: {
            default: '#e6edf3',
            muted: '#7d8590',
            subtle: '#6e7681',
          },
          border: {
            default: '#30363d',
            muted: '#21262d',
            subtle: '#21262d',
          },
        },
        // PullLens brand
        brand: {
          50: '#f0f4ff',
          100: '#e0e9ff',
          200: '#c7d7fe',
          300: '#a5bcfd',
          400: '#818dfb',
          500: '#6366f1',
          600: '#4f46e5',
          700: '#4338ca',
          800: '#3730a3',
          900: '#312e81',
          950: '#1e1b4b',
        },
      },
      fontFamily: {
        sans: ['-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Noto Sans', 'Helvetica', 'Arial', 'sans-serif'],
        mono: ['SFMono-Regular', 'Consolas', 'Liberation Mono', 'Menlo', 'Courier', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.625rem', { lineHeight: '1rem' }],
      },
      boxShadow: {
        'overlay-sm': '0 1px 3px rgba(31, 35, 40, 0.12), 0 8px 24px rgba(66, 74, 83, 0.12)',
        overlay: '0 8px 24px rgba(140, 149, 159, 0.2)',
        'floating': '0 16px 32px rgba(0,0,0,0.24), 0 2px 8px rgba(0,0,0,0.12)',
      },
      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-in-right': 'slideInRight 0.3s cubic-bezier(0.16, 1, 0.3, 1)',
        'slide-up': 'slideUp 0.2s ease-out',
        'pulse-soft': 'pulseSoft 2s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'shimmer': 'shimmer 2s linear infinite',
      },
      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideInRight: {
          '0%': { transform: 'translateX(100%)', opacity: '0' },
          '100%': { transform: 'translateX(0)', opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(8px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        },
        pulseSoft: {
          '0%, 100%': { opacity: '1' },
          '50%': { opacity: '0.5' },
        },
        shimmer: {
          '0%': { transform: 'translateX(-100%)' },
          '100%': { transform: 'translateX(100%)' },
        },
      },
    },
  },
  plugins: [],
};
