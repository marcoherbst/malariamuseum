import { defineConfig } from 'astro/config';

export default defineConfig({
  site: 'https://malariamuseum.com',
  trailingSlash: 'always',
  // The shop page was removed; old links to it go to the collection.
  redirects: { '/shop/': '/collection/' },
  build: { format: 'directory' },
});
