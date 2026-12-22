/** @type {import('tailwindcss').Config} */

// Neutral grey scale. The app was built on Tailwind's blue-tinted `slate`;
// remapping slate/indigo/sky to true neutrals keeps the design black and white.
const neutral = {
  50: '#F7F7F7',
  100: '#EFEFEF',
  200: '#E2E2E2',
  300: '#CACACA',
  400: '#8F8F8F',
  500: '#6B6B6B',
  600: '#525252',
  700: '#3D3D3D',
  800: '#262626',
  900: '#141414',
  950: '#000000',
};

export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
    '../../packages/ui/src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"IBM Plex Sans"', 'system-ui', '-apple-system', 'Segoe UI', 'sans-serif'],
        serif: ['"Libre Caslon Text"', 'Georgia', 'serif'],
        mono: ['"IBM Plex Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        slate: neutral,
        gray: neutral,
        indigo: neutral,
        sky: neutral,
        ink: 'rgb(var(--ink) / <alpha-value>)',
        paper: 'rgb(var(--paper) / <alpha-value>)',
        wash: 'rgb(var(--wash) / <alpha-value>)',
        rule: 'rgb(var(--rule) / <alpha-value>)',
        muted: 'rgb(var(--muted) / <alpha-value>)',
        seal: 'rgb(var(--seal) / <alpha-value>)',
        emerald: {
          50: '#ECF7F1', 100: '#D3EEDF', 200: '#A7DCBF', 300: '#6FC39A', 400: '#3DD68C',
          500: '#16A064', 600: '#0E7A4B', 700: '#0B6340', 800: '#094D33', 900: '#073B27',
        },
        brand: {
          primary: 'rgb(var(--ink) / <alpha-value>)',
          surface: 'rgb(var(--paper) / <alpha-value>)',
          text: 'rgb(var(--ink) / <alpha-value>)',
        },
      },
      borderRadius: {
        DEFAULT: '4px',
        md: '4px',
        lg: '6px',
        xl: '8px',
        '2xl': '10px',
      },
      boxShadow: {
        sm: 'none',
        DEFAULT: 'none',
        lift: '0 1px 2px rgb(0 0 0 / 0.06), 0 12px 32px -8px rgb(0 0 0 / 0.18)',
      },
      letterSpacing: {
        display: '-0.02em',
      },
    },
  },
  plugins: [],
};
