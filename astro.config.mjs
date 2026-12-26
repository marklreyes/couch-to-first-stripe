import { defineConfig } from 'astro/config';

// `astro dev` doesn't serve public/index.html at "/", so point it there.
// Production doesn't need this: Netlify serves dist/index.html.
const homepageInDev = {
  name: 'homepage-in-dev',
  hooks: {
    'astro:server:setup': ({ server }) => {
      server.middlewares.use((req, _res, next) => {
        if (req.url === '/' || req.url?.startsWith('/?')) req.url = req.url.replace('/', '/index.html');
        next();
      });
    },
  },
};

// Astro builds the blog only. Everything in public/ is copied to dist/ as is.
export default defineConfig({
  site: 'https://couchtofirststripe.com',
  // Compression drops the spaces between inline links in the footer.
  compressHTML: false,
  integrations: [homepageInDev],
});
