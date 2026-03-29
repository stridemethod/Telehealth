import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './pages/**/*.{js,ts,jsx,tsx,mdx}',
    './components/**/*.{js,ts,jsx,tsx,mdx}',
    './app/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  theme: {
    extend: {
      colors: {
        energy: {
          low: '#ef4444',
          moderate: '#f59e0b',
          good: '#22c55e',
          high: '#06b6d4',
        },
      },
    },
  },
  plugins: [],
};

export default config;
