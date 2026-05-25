import type { Config } from 'tailwindcss';

export const sharedTailwindConfig = {
  darkMode: ['class'],
  theme: {
    extend: {
      colors: {
        brand: {
          50: '#ecfeff',
          100: '#cffafe',
          500: '#0ea5a4',
          600: '#0f766e',
          700: '#115e59',
        },
      },
    },
  },
} satisfies Partial<Config>;
