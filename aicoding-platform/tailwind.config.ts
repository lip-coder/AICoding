import type { Config } from 'tailwindcss';

const config: Config = {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  corePlugins: {
    preflight: false,
  },
  theme: {
    extend: {
      colors: {
        sidebar: '#252526',
        'sidebar-hover': '#2a2d2e',
        'sidebar-active': '#37373d',
        'sidebar-text': '#cccccc',
        'editor-bg': '#1e1e1e',
        'editor-text': '#d4d4d4',
        'statusbar': '#007acc',
        'accent': '#0078d4',
        'accent-hover': '#1a8ad4',
        'panel-border': '#3c3c3c',
        'chat-bg': '#f5f5f5',
      },
    },
  },
  plugins: [],
};

export default config;
