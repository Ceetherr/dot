import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'serve-root-pwa-assets',
        apply: 'serve',
        configureServer(server) {
          const mimeTypes: Record<string, string> = {
            '/manifest.json': 'application/manifest+json; charset=utf-8',
            '/firebase-applet-config.json': 'application/json; charset=utf-8',
            '/sw.js': 'application/javascript; charset=utf-8',
            '/icon.svg': 'image/svg+xml; charset=utf-8',
          };
          server.middlewares.use((req, res, next) => {
            const urlPath = (req.url || '').split('?')[0];
            if (urlPath in mimeTypes) {
              const filePath = path.resolve(__dirname, urlPath.slice(1));
              if (fs.existsSync(filePath)) {
                res.setHeader('Content-Type', mimeTypes[urlPath]);
                res.end(fs.readFileSync(filePath));
                return;
              }
            }
            next();
          });
        },
      },
      {
        name: 'copy-root-pwa-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          if (!fs.existsSync(distDir)) return;
          for (const file of ['manifest.json', 'firebase-applet-config.json', 'sw.js', 'icon.svg']) {
            const src = path.resolve(__dirname, file);
            const dest = path.resolve(distDir, file);
            if (fs.existsSync(src)) {
              fs.copyFileSync(src, dest);
            }
          }
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
