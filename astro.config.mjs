// @ts-check
import { defineConfig } from 'astro/config';
import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { prepareGallery } from './tools/gallery-previews.mjs';

await prepareGallery();

// The custom domain serves the site from its root; do not set a base path.
export default defineConfig({
  site: 'https://williamkearns.org',
  trailingSlash: 'always',
  integrations: [mdx(), sitemap()],
  markdown: {
    shikiConfig: {
      themes: {
        light: 'everforest-light',
        dark: 'everforest-dark',
      },
      defaultColor: false,
      wrap: true,
    },
  },
});
