import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://malariamuseum.com',
  trailingSlash: 'always',
  build: { format: 'directory' },
});
