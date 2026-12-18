import { defineConfig } from 'astro/config';
import cloudflare from '@astrojs/cloudflare';
import { cacheCloudflare } from '@astrojs/cloudflare/cache';
import react from '@astrojs/react';
import sanity from '@sanity/astro';

export default defineConfig({
  output: 'server',
  adapter: cloudflare({
    imageService: 'passthrough',
  }),
  session: false,
  cache: {
    provider: cacheCloudflare(),
  },
  routeRules: {
    '/': { maxAge: 3600, swr: 86400, tags: ['landing'] },
    '/studio/[...params]': { maxAge: 3600, swr: 86400, tags: ['studio'] },
  },
  compressHTML: true,
  build: {
    inlineStylesheets: 'always',
  },
  integrations: [
    react(),
    sanity({
      projectId: '4dl4ku3d',
      dataset: 'production',
      useCdn: false,
      studioBasePath: '/studio',
      injectTypes: true,
    }),
  ],
});
