import fs from 'node:fs';
import path from 'path';
import dotenv from 'dotenv';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { getCloudinaryClient, isValidCloudinaryUrl } from './api/_cloudinary.js';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');

  // Populate process.env for dev server middleware (AI & Cloudinary)
  Object.keys(env).forEach((key) => {
    if (env[key]) {
      process.env[key] = env[key];
    }
  });

  // Apply local-only .env.local overrides (gitignored) so local settings override
  // any inherited shell/container placeholder env vars (e.g. localhost:5000).
  const localEnvPath = path.resolve(process.cwd(), '.env.local');
  const localViteDefine = {};
  if (fs.existsSync(localEnvPath)) {
    try {
      const parsedLocal = dotenv.parse(fs.readFileSync(localEnvPath, 'utf8'));
      Object.entries(parsedLocal).forEach(([key, value]) => {
        if (value) {
          process.env[key] = value;
          if (key.startsWith('VITE_')) {
            localViteDefine[`import.meta.env.${key}`] = JSON.stringify(value);
          }
        }
      });
    } catch (err) {
      console.warn('Notice reading .env.local:', err?.message || err);
    }
  }

  if (process.env.CLOUDINARY_URL && !isValidCloudinaryUrl(process.env.CLOUDINARY_URL)) {
    console.warn("Cloudinary dev middleware notice: CLOUDINARY_URL is invalid and will be ignored until it begins with 'cloudinary://'.");
  }

  return {
    define: localViteDefine,
    plugins: [
      react(),
      tailwindcss(),
      {
        name: 'api-upload-dev-server',
        configureServer(server) {
          // Handle AI requests locally in dev server
          server.middlewares.use('/api/ai', async (req, res) => {
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

            if (req.method === 'OPTIONS') {
              res.statusCode = 200;
              return res.end();
            }

            const mockRes = {
              statusCode: 200,
              headers: {},
              setHeader(k, v) { res.setHeader(k, v); return this; },
              status(code) { this.statusCode = code; return this; },
              json(obj) {
                res.statusCode = this.statusCode;
                res.setHeader('Content-Type', 'application/json');
                res.end(JSON.stringify(obj));
                return this;
              },
              end() {
                res.statusCode = this.statusCode;
                res.end();
                return this;
              }
            };

            let body = {};
            if (req.method === 'POST') {
              let raw = '';
              req.on('data', (chunk) => { raw += chunk; });
              await new Promise((resolve) => req.on('end', resolve));
              try { body = JSON.parse(raw); } catch {
                // ignore
              }
            }

            try {
              const aiHandlerPath = path.resolve(process.cwd(), 'api/ai.js');
              if (!fs.existsSync(aiHandlerPath)) {
                res.statusCode = 501;
                res.setHeader('Content-Type', 'application/json');
                return res.end(JSON.stringify({ error: 'Local /api/ai endpoint is not configured in this repository.' }));
              }
              const { default: handler } = await import('./api/ai.js');
              const urlObj = new URL(req.url, 'http://localhost');
              const mockReq = {
                method: req.method,
                query: Object.fromEntries(urlObj.searchParams),
                body
              };
              await handler(mockReq, mockRes);
            } catch (err) {
              console.error('Dev AI Middleware Error:', err);
              res.statusCode = 500;
              res.setHeader('Content-Type', 'application/json');
              res.end(JSON.stringify({ error: err.message || 'Internal AI dev middleware error' }));
            }
          });

          // Handle Uploads locally via Cloudinary
          server.middlewares.use('/api/upload', async (req, res) => {
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
            res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

            if (req.method === 'OPTIONS') {
              res.statusCode = 200;
              return res.end();
            }

            if (req.method !== 'POST') {
              res.statusCode = 405;
              return res.end(JSON.stringify({ error: 'Method not allowed' }));
            }

            let body = '';
            req.on('data', (chunk) => {
              body += chunk;
            });

            req.on('end', async () => {
              try {
                const parsedBody = JSON.parse(body);
                const { imageBase64, fileName, contentType } = parsedBody;

                if (!imageBase64) {
                  res.statusCode = 400;
                  res.setHeader('Content-Type', 'application/json');
                  return res.end(JSON.stringify({ error: 'Missing imageBase64 parameter' }));
                }

                const dataUri = imageBase64.startsWith('data:')
                  ? imageBase64
                  : `data:${contentType || 'image/png'};base64,${imageBase64}`;

                const cleanFileName = (fileName || 'image')
                  .toLowerCase()
                  .replace(/\.[^/.]+$/, '')
                  .replace(/[^a-z0-9]/g, '-');

                const cloudinary = await getCloudinaryClient();
                if (!cloudinary) {
                  throw new Error('Cloudinary is not configured');
                }

                const uploadResponse = await cloudinary.uploader.upload(dataUri, {
                  folder: 'blog',
                  public_id: `${Date.now()}-${cleanFileName}`,
                  resource_type: 'auto',
                });

                const host = req.headers.host || 'localhost:3000';
                const protocol = host.includes('localhost') ? 'http' : 'https';
                const maskedUrl = `${protocol}://${host}/media/${uploadResponse.public_id}`;

                res.statusCode = 200;
                res.setHeader('Content-Type', 'application/json');
                return res.end(JSON.stringify({
                  success: true,
                  url: maskedUrl,
                  key: uploadResponse.public_id
                }));
              } catch (err) {
                console.error('Dev Upload Error:', err);
                try {
                  const parsedBody = JSON.parse(body);
                  if (parsedBody && parsedBody.imageBase64) {
                    const fallbackUrl = parsedBody.imageBase64.length <= 500000
                      ? parsedBody.imageBase64
                      : 'https://images.unsplash.com/photo-1618005182384-a83a8bd57fbe?auto=format&fit=crop&w=1200&q=80';
                    res.statusCode = 200;
                    res.setHeader('Content-Type', 'application/json');
                    return res.end(JSON.stringify({
                      success: true,
                      url: fallbackUrl,
                      key: `dev-${Date.now()}`
                    }));
                  }
                } catch {
                  // ignore fallback error
                }

                res.statusCode = 500;
                res.setHeader('Content-Type', 'application/json');
                return res.end(JSON.stringify({ error: err.message || 'Failed to upload image' }));
              }
            });
          });

          // Handle /media/ requests locally by streaming Cloudinary images secretly
          server.middlewares.use('/media', async (req, res, next) => {
            try {
              const urlParts = (req.url || '').split('?')[0];
              const mediaKey = urlParts.replace(/^\/+/, '');
              if (!mediaKey) return next();

              const cloudinary = await getCloudinaryClient();
              if (!cloudinary) return next();

              const secureUrl = cloudinary.url(mediaKey, {
                secure: true,
                resource_type: 'image',
              });

              const response = await fetch(secureUrl);
              if (!response.ok) return next();

              const contentType = response.headers.get('content-type') || 'image/png';
              res.setHeader('Content-Type', contentType);
              res.setHeader('Cache-Control', 'public, max-age=31536000');

              const arrayBuffer = await response.arrayBuffer();
              return res.end(Buffer.from(arrayBuffer));
            } catch {
              return next();
            }
          });
        },
      },
    ],
    resolve: {
      alias: {
        '@': path.resolve(process.cwd(), './src'),
      },
    },
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-router-dom',
        'react-helmet-async',
        'lucide-react',
        'motion/react',
        'react-phone-number-input',
      ],
    },
    server: {
      port: 3000,
      hmr: process.env.DISABLE_HMR !== 'true',
      proxy: {
        '/api': {
          target: (
            process.env.VITE_BACKEND_URL ||
            process.env.VITE_API_URL ||
            process.env.VITE_CMS_API_URL ||
            'http://localhost:5000'
          ).trim().replace(/\/+$/, ''),
          changeOrigin: true,
          secure: false,
        },
        '/uploads': {
          target: (
            process.env.VITE_BACKEND_URL ||
            process.env.VITE_API_URL ||
            process.env.VITE_CMS_API_URL ||
            'http://localhost:5000'
          ).trim().replace(/\/+$/, ''),
          changeOrigin: true,
          secure: false,
        },
      },
    },
    build: {
      target: 'es2022',
      cssCodeSplit: true,
      chunkSizeWarningLimit: 1500,
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (!id.includes('node_modules')) return undefined;
            // Vendor chunks — stable long-lived caches (no catch-all vendor-misc so lazy deps stay split)
            if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/scheduler/')) {
              return 'vendor-react';
            }
            if (id.includes('node_modules/react-router-dom/') || id.includes('node_modules/react-router/') || id.includes('node_modules/@remix-run/')) {
              return 'vendor-router';
            }
            if (id.includes('node_modules/lucide-react/')) {
              return 'vendor-icons';
            }
            if (id.includes('node_modules/firebase/')) {
              return 'vendor-firebase';
            }
            if (id.includes('node_modules/motion/') || id.includes('node_modules/framer-motion/')) {
              return 'vendor-motion';
            }
            if (id.includes('node_modules/three/') || id.includes('node_modules/@react-three/')) {
              return 'vendor-three';
            }
            return undefined;
          },
        },
      },
    }
  };
});
