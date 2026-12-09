import { defineConfig, loadEnv, type Plugin, type ViteDevServer } from 'vite';
import react from '@vitejs/plugin-react';
import { mkdir, writeFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { resolveAdminApiOriginWithFallback } from './src/lib/apiOrigin.ts';

function releaseManifest(): Plugin {
  const getManifest = () => ({
    commit: process.env.VERCEL_GIT_COMMIT_SHA ?? null,
    environment: process.env.VERCEL_ENV ?? null,
  });
  return {
    name: 'equa-release-manifest',
    configureServer(server: ViteDevServer) {
      server.middlewares.use('/release.json', (_request: IncomingMessage, response: ServerResponse) => {
        response.setHeader('Content-Type', 'application/json');
        response.setHeader('Cache-Control', 'no-store');
        response.end(JSON.stringify(getManifest()));
      });
    },
    async closeBundle() {
      await mkdir(resolve('dist'), { recursive: true });
      await writeFile(resolve('dist/release.json'), `${JSON.stringify(getManifest(), null, 2)}\n`);
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd());
  const isLocalRuntime = env.VITE_EQUA_RUNTIME_TARGET === 'local' || mode === 'development';
  const { origin: apiTarget } = isLocalRuntime
    ? resolveAdminApiOriginWithFallback(env.VITE_EQUA_LOCAL_API_URL || '', true, 'http://127.0.0.1:8080')
    : resolveAdminApiOriginWithFallback(env.VITE_API_URL || '', false, 'https://api-production-7481b3b7.up.railway.app');

  return {
    plugins: [react(), releaseManifest()],
    build: {
      // Keep the 800 kB warning visible: the request-lazy 3D preview chunk is larger than this raw-size ceiling.
      chunkSizeWarningLimit: 800,
      sourcemap: true,
    },
    server: {
      proxy: {
        '/api/backend': {
          target: apiTarget,
          changeOrigin: true,
          secure: true,
          rewrite: (path) => path.replace(/^\/api\/backend/, ''),
          configure: (proxy) => {
            // TEMPORARY LOCAL DEV ONLY: do not add localhost to production CORS.
            // The backend receives a server-to-server request, not browser localhost Origin.
            proxy.on('proxyReq', (proxyRequest) => proxyRequest.removeHeader('origin'));
          },
        },
      },
    },
  };
});
