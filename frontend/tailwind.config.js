/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        bg: 'rgb(var(--bg) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        'surface-muted': 'rgb(var(--surface-muted) / <alpha-value>)',
        'surface-input': 'rgb(var(--surface-input) / <alpha-value>)',
        primary: 'rgb(var(--primary) / <alpha-value>)',
        'primary-hover': 'rgb(var(--primary-hover) / <alpha-value>)',
        'primary-fg': 'rgb(var(--primary-fg) / <alpha-value>)',
        'primary-soft': 'rgb(var(--primary-soft) / <alpha-value>)',
        secondary: 'rgb(var(--secondary) / <alpha-value>)',
        accent: 'rgb(var(--accent) / <alpha-value>)',
        gold: 'rgb(var(--gold) / <alpha-value>)',
        teal: 'rgb(var(--teal) / <alpha-value>)',
        plum: 'rgb(var(--plum) / <alpha-value>)',
        coral: 'rgb(var(--coral) / <alpha-value>)',
        ink: 'rgb(var(--text) / <alpha-value>)',
        'ink-muted': 'rgb(var(--text-muted) / <alpha-value>)',
        'ink-subtle': 'rgb(var(--text-subtle) / <alpha-value>)',
        border: 'rgb(var(--border) / <alpha-value>)',
        'border-strong': 'rgb(var(--border-strong) / <alpha-value>)',
        success: 'rgb(var(--success) / <alpha-value>)',
        warning: 'rgb(var(--warning) / <alpha-value>)',
        danger: 'rgb(var(--danger) / <alpha-value>)',
        info: 'rgb(var(--info) / <alpha-value>)',
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 1px 2px rgba(24, 34, 21, 0.04), 0 4px 12px rgba(24, 34, 21, 0.04)',
        card: '0 2px 6px rgba(24, 34, 21, 0.05), 0 12px 28px -12px rgba(24, 34, 21, 0.09)',
        glow: '0 8px 24px -6px rgba(79, 138, 91, 0.35)',
        'gold-glow': '0 8px 24px -6px rgba(212, 154, 42, 0.38)',
        modal: '0 20px 50px -12px rgba(15, 22, 13, 0.25)',
      },
      keyframes: {
        popIn: {
          '0%': { transform: 'scale(0.88)', opacity: '0' },
          '60%': { transform: 'scale(1.06)', opacity: '1' },
          '100%': { transform: 'scale(1)', opacity: '1' },
        },
        floatUp: {
          '0%': { transform: 'translateY(8px) scale(0.92)', opacity: '0' },
          '18%': { transform: 'translateY(0) scale(1.04)', opacity: '1' },
          '80%': { transform: 'translateY(-10px) scale(1)', opacity: '1' },
          '100%': { transform: 'translateY(-22px) scale(0.95)', opacity: '0' },
        },
        confettiFall: {
          '0%': { transform: 'translate(0, 0) rotate(0deg) scale(1)', opacity: '1' },
          '100%': { transform: 'translate(var(--tx), var(--ty)) rotate(var(--rot)) scale(0.6)', opacity: '0' },
        },
      },
      animation: {
        'pop-in': 'popIn 260ms cubic-bezier(0.22, 1, 0.36, 1)',
        'float-up': 'floatUp 1900ms cubic-bezier(0.22, 1, 0.36, 1) forwards',
        'confetti-fall': 'confettiFall 900ms cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
    },
  },
  plugins: [],
};
