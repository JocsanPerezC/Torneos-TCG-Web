import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { loadEnv } from 'vite';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';
import path from 'node:path';

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  // Supports the variables Vite expects and the Next.js names copied from the
  // Supabase Connect dialog, without putting credentials in source control.
  const env = loadEnv(mode, process.cwd(), '');
  return {
    plugins: [
      react(),
      tailwindcss(),
      // App instalable (PWA): ver docs/decisions/0009-app-instalable.md.
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: 'auto',
        includeAssets: ['edh-tournaments-icon.svg', 'icons/apple-touch-icon.png'],
        manifest: {
          id: '/',
          name: 'EDH Tournaments',
          short_name: 'EDH Tournaments',
          description:
            'Organiza torneos de Commander (EDH) multijugador: mesas, rondas, clasificación y estadísticas.',
          lang: 'es',
          // La app instalada abre en el panel; sin sesión, /dashboard lleva a /login.
          start_url: '/dashboard',
          scope: '/',
          display: 'standalone',
          background_color: '#fcfaec',
          theme_color: '#fcfaec',
          icons: [
            { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
            { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
            {
              src: '/icons/maskable-512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Se guardan los archivos de la app para abrirla y usar el contador sin conexión. Los
          // datos (Supabase) no pasan por aquí: siempre vienen de la red.
          globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,ico}'],
          // El muestrario solo existe en localhost; el HTML de verificación de Google y la imagen de
          // la vista previa al compartir (og-image.png) no son de la app.
          globIgnores: ['**/ComponentShowcasePage-*', '**/google*.html', '**/og-image.png'],
          navigateFallback: '/index.html',
          // Archivos con extensión (sitemap, robots, verificación de Google) no son rutas de la app.
          navigateFallbackDenylist: [/\/[^/?]+\.[^/]+$/],
          cleanupOutdatedCaches: true,
          runtimeCaching: [
            {
              urlPattern: ({ url }) => url.origin === 'https://fonts.googleapis.com',
              handler: 'StaleWhileRevalidate',
              options: { cacheName: 'google-fonts-css' },
            },
            {
              urlPattern: ({ url }) => url.origin === 'https://fonts.gstatic.com',
              handler: 'CacheFirst',
              options: {
                cacheName: 'google-fonts',
                expiration: { maxEntries: 20, maxAgeSeconds: 60 * 60 * 24 * 365 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
          ],
        },
      }),
    ],
    resolve: { alias: { '@': path.resolve(process.cwd(), 'src') } },
    server: { host: true },
    build: {
      rolldownOptions: {
        output: {
          codeSplitting: {
            groups: [
              {
                name: 'react',
                test: /node_modules[\\/](react|react-dom|react-router-dom)([\\/]|$)/,
                priority: 2,
              },
              { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/, priority: 2 },
              // El resto de librerías (GSAP, QR…) va con la pantalla que la usa.
            ],
          },
        },
      },
    },
    define: {
      'import.meta.env.VITE_SUPABASE_URL': JSON.stringify(
        env.VITE_SUPABASE_URL ?? env.NEXT_PUBLIC_SUPABASE_URL,
      ),
      'import.meta.env.VITE_SUPABASE_ANON_KEY': JSON.stringify(
        env.VITE_SUPABASE_ANON_KEY ?? env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
      ),
    },
    test: {
      globals: true,
      // La lógica pura corre en Node; solo los componentes (.test.tsx) cargan el navegador
      // simulado, que es lo que más tarda. Un .test.ts que lo necesite lo pide con
      // `// @vitest-environment jsdom` en su primera línea.
      projects: [
        {
          extends: true,
          test: {
            name: 'logica',
            environment: 'node',
            include: ['src/**/*.test.ts', 'tests/**/*.test.ts'],
          },
        },
        {
          extends: true,
          test: {
            name: 'componentes',
            environment: 'jsdom',
            include: ['src/**/*.test.tsx'],
            setupFiles: './src/test/setup.ts',
          },
        },
      ],
    },
  };
});
