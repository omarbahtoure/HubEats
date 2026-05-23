import type { Config } from 'tailwindcss';

/**
 * Tailwind config-Italian Touch theme.
 *
 * Étend la palette Tailwind avec les couleurs drapeau italien (verde, bianco, rosso)
 * + couleurs sémantiques pour le mapping des statuts métier (Order, Delivery, Role).
 *
 * Toutes les couleurs sont disponibles aussi en CSS variables (cf. src/styles/globals.css)
 * pour permettre un thème dark futur sans changement de markup.
 */
const config: Config = {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: '1rem',
      screens: {
        '2xl': '1400px',
      },
    },
    extend: {
      colors: {
        // ===== ITALIAN PALETTE =====
        verde: {
          DEFAULT: '#009246',
          hover: '#007a3a',
          light: '#E6F4EC',
          dark: '#006B33',
        },
        rosso: {
          DEFAULT: '#CE2B37',
          hover: '#A52129',
          light: '#FBEAEB',
          dark: '#8F1B22',
        },
        bianco: {
          DEFAULT: '#FFFFFF',
          soft: '#FAFAFA',
        },
        nero: {
          DEFAULT: '#1A1A1A',
          soft: '#262626',
        },

        // ===== GREYS NEUTRAL =====
        grigio: {
          50: '#F9FAFB',
          100: '#F3F4F6',
          200: '#E5E7EB',
          300: '#D1D5DB',
          400: '#9CA3AF',
          500: '#6B7280',
          600: '#4B5563',
          700: '#374151',
          800: '#1F2937',
          900: '#111827',
        },

        // ===== SEMANTIC =====
        warning: {
          DEFAULT: '#F59E0B',
          light: '#FEF3C7',
          dark: '#B45309',
        },
        info: {
          DEFAULT: '#3B82F6',
          light: '#DBEAFE',
          dark: '#1E40AF',
        },
        purple: {
          DEFAULT: '#8B5CF6',
          light: '#EDE9FE',
          dark: '#6D28D9',
        },

        // ===== CSS variables fallback (pour theme switch futur) =====
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        border: 'hsl(var(--border))',
        ring: 'hsl(var(--ring))',
      },

      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['Cal Sans', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['JetBrains Mono', 'Fira Code', 'monospace'],
      },

      borderRadius: {
        sm: '0.25rem',   // 4px
        md: '0.5rem',    // 8px
        lg: '0.75rem',   // 12px
        xl: '1rem',      // 16px
        '2xl': '1.5rem', // 24px
      },

      boxShadow: {
        sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
        md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -2px rgba(0, 0, 0, 0.05)',
        lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -4px rgba(0, 0, 0, 0.05)',
        xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 8px 10px -6px rgba(0, 0, 0, 0.05)',
        // Glow effects italiens
        verde: '0 4px 14px 0 rgba(0, 146, 70, 0.25)',
        'verde-lg': '0 10px 30px -5px rgba(0, 146, 70, 0.4)',
        rosso: '0 4px 14px 0 rgba(206, 43, 55, 0.25)',
        'rosso-lg': '0 10px 30px -5px rgba(206, 43, 55, 0.4)',
        // Inner pour inputs focused
        'inner-verde': 'inset 0 0 0 2px #009246',
        'inner-rosso': 'inset 0 0 0 2px #CE2B37',
      },

      animation: {
        'fade-in': 'fadeIn 0.2s ease-out',
        'slide-up': 'slideUp 0.3s ease-out',
        'pulse-slow': 'pulse 3s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        shimmer: 'shimmer 2s linear infinite',
      },

      keyframes: {
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { opacity: '0', transform: 'translateY(10px)' },
          '100%': { opacity: '1', transform: 'translateY(0)' },
        },
        shimmer: {
          '0%': { backgroundPosition: '-1000px 0' },
          '100%': { backgroundPosition: '1000px 0' },
        },
      },
    },
  },
  plugins: [],
};

export default config;
