import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://blog.ghy.ccwu.cc',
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
