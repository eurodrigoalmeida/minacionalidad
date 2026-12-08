import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Endereço público do site, usado nas tags de preview de links (og:image precisa de URL absoluta).
// Na Vercel, VERCEL_PROJECT_PRODUCTION_URL é o domínio de produção (passa a ser minacionalidad.es
// automaticamente quando o domínio for ligado). Fora da Vercel, usa o endereço atual.
const siteUrl = (
  process.env.SITE_URL ||
  (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
  'https://minacionalidad.vercel.app'
).replace(/\/+$/, '');

export default defineConfig({
  plugins: [
    react(),
    {
      name: 'site-url-nas-meta-tags',
      transformIndexHtml: {
        order: 'pre',
        handler: (html) => html.replaceAll('%SITE_URL%', siteUrl),
      },
    },
  ],
  server: { port: 5173 },
});
