import { defineConfig, type Connect } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'
const rewrite: Connect.NextHandleFunction = (req, _res, next) => {
  req.url = req.url?.replace(/^\/(?:kahwin\/?)?(?=\?|$)/, '/kahwin.html')
  next()
}
export default defineConfig({
  plugins: [
    {
      name: 'wedding-routes',
      configureServer(s) {
        s.middlewares.use(rewrite)
      },
      configurePreviewServer(s) {
        s.middlewares.use(rewrite)
      },
    },
    react(),
    tailwind(),
    VitePWA({
      manifest: false,
      registerType: 'autoUpdate',
      injectRegister: 'auto',
      workbox: {
        navigateFallback: null,
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2,webmanifest}'],
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin, request }) =>
              sameOrigin &&
              request.mode === 'navigate' &&
              /^\/(kahwin(\.html|\/)?)?$/.test(url.pathname),
            handler: 'NetworkFirst',
            options: { cacheName: 'halaman', precacheFallback: { fallbackURL: '/kahwin.html' } },
          },
        ],
      },
    }),
  ],
  server: { host: '0.0.0.0', port: 3000, allowedHosts: true },
  preview: { host: '0.0.0.0', port: 3000 },
  build: { rollupOptions: { input: 'kahwin.html' } },
})
