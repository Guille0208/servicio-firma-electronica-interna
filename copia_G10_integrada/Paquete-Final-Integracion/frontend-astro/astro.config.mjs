import { defineConfig } from 'astro/config';
import vercel from '@astrojs/vercel';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  output: 'static',

  adapter: vercel(),

  server: {
    port: 3000,
    host: '127.0.0.1'
  },

  vite: {
    plugins: [tailwindcss()]
  }
});