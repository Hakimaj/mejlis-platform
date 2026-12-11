import path from 'node:path';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vitest/config';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig({
  plugins: [react(), VitePWA({
    registerType:'prompt',
    manifest:{
      name:'Majlis Public Portal',
      short_name:'Majlis',
      theme_color:'#0F5B4D',
      background_color:'#ffffff',
      display:'standalone',
      start_url:'/',
      icons:[
        {src:'/favicon.svg',sizes:'any',type:'image/svg+xml',purpose:'any'}
      ],
    },
    workbox:{
      navigateFallback:'/index.html',
      navigateFallbackDenylist:[/^\/pay\//,/^\/api\/public\/(donations|membership|receipts)/],
      runtimeCaching:[
        {urlPattern:/^https:\/\/(?:upload\.wikimedia\.org|images\.unsplash\.com|images\.pexels\.com)\//i,handler:'StaleWhileRevalidate',options:{cacheName:'public-media',expiration:{maxEntries:100,maxAgeSeconds:30*24*60*60},cacheableResponse:{statuses:[0,200]}}},
        {urlPattern:/^https:\/\/.*tile\.openstreetmap\.org\/.*/i,handler:'CacheFirst',options:{cacheName:'public-map-tiles',expiration:{maxEntries:200,maxAgeSeconds:7*24*60*60}}},
        {urlPattern:/\/api\/public\/(announcements|institutions)/,handler:'StaleWhileRevalidate',options:{cacheName:'public-directory-cache'}},
        {urlPattern:/\/api\/public\/(donations|membership|receipts|campaign)/,handler:'NetworkOnly'},
      ],
    },
  })],
  resolve: {
    alias: {
      '@/api': path.resolve(import.meta.dirname, './src/admin/api'),
      '@/components/common': path.resolve(import.meta.dirname, './src/shared/components/common'),
      '@/components/layout': path.resolve(import.meta.dirname, './src/admin/layout'),
      '@/components/ui': path.resolve(import.meta.dirname, './src/shared/components/ui'),
      '@/features': path.resolve(import.meta.dirname, './src/admin/features'),
      '@/hooks': path.resolve(import.meta.dirname, './src/admin/hooks'),
      '@/lib': path.resolve(import.meta.dirname, './src/shared/lib'),
      '@/locales': path.resolve(import.meta.dirname, './src/shared/locales'),
      '@/mocks': path.resolve(import.meta.dirname, './src/shared/mocks'),
      '@/routes': path.resolve(import.meta.dirname, './src/admin/routes'),
      '@/stores': path.resolve(import.meta.dirname, './src/shared/stores'),
      '@/types': path.resolve(import.meta.dirname, './src/shared/types'),
      '@': path.resolve(import.meta.dirname, './src'),
    },
  },
  server: {
    port: 5173,
    host: true,
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: ['./src/test/setup.ts'],
    css: false,
  },
});
