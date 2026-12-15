import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://dxghy.me',
  output: 'static',
  trailingSlash: 'always',
  markdown: {
    shikiConfig: {
      themes: {
        light: 'vitesse-light',
        dark: 'vitesse-dark',
      },
      wrap: false,
    },
  },
});
