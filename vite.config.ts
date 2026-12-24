import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate', // com 'prompt' os browsers ficavam presos na versão antiga
      includeAssets: ['favicon.svg', 'apple-touch-icon.png'],
      manifest: {
        name: 'EquiSecure - Avaliação de Biossegurança Equina',
        short_name: 'EquiSecure',
        description: 'Aplicação para avaliação de biossegurança em instalações equinas',
        theme_color: '#2F4F4F',
        background_color: '#F5F5DC',
        display: 'standalone',
        orientation: 'portrait',
        scope: '/',
        start_url: '/',
        icons: [
          // Estes ícones (com fundo) serão usados para o ecrã principal.
          // Certifique-se que pwa-192x192.png e pwa-512x512.png estão na sua pasta 'public'.
          {
            src: 'pwa-192x192.png',
            sizes: '192x192',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png'
          },
          {
            src: 'pwa-512x512.png',
            sizes: '512x512',
            type: 'image/png',
            purpose: 'any maskable'
          }
        ]
      },
      // --- A ÚNICA ALTERAÇÃO É ADICIONAR ESTA SECÇÃO ---
      pwaAssets: {
        // Esta imagem (sem fundo) será usada para gerar a splash screen.
        // Certifique-se que o ficheiro 'logo-transparent.png' está na sua pasta 'public'.
        image: 'logo-transparent.png', 
      },
      // --- FIM DA ALTERAÇÃO ---
      workbox: {
        globPatterns: ['**/*.{js,css,html,ico,png,svg}'],
        runtimeCaching: [
          {
            urlPattern: /^https:\/\/.*\.supabase\.co\/.*/i,
            handler: 'NetworkFirst',
            options: {
              cacheName: 'supabase-cache',
              expiration: {
                maxEntries: 10,
                maxAgeSeconds: 60 * 60 * 24 * 365 // <== 365 days
              }
            }
          }
        ]
      }
    })
  ],
})