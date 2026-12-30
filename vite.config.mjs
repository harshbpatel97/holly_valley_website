import { createHash } from 'node:crypto';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

// The only environment variables copied into the public site.
// Everything here can be read by any visitor: never add a key, token or password.
const PUBLIC_VARS = [
  'REACT_APP_GA_ID',
  'REACT_APP_CHAT_API_URL',
  'REACT_APP_SIGNAGE_SLIDE_DURATION_MS',
  'REACT_APP_GOOGLE_DRIVE_FETCH_INTERVAL_DAYS',
];

export function publicDefines(env, command) {
  const values = Object.fromEntries(PUBLIC_VARS.map((name) => [name, env[name]]));

  // Publish a hash of the signage token, never the token itself.
  const signageToken = (env.SIGNAGE_TOKEN || env.REACT_APP_SIGNAGE_TOKEN || '').trim();
  values.SIGNAGE_TOKEN_SHA256 = signageToken
    ? createHash('sha256').update(signageToken).digest('hex')
    : '';

  // Direct Gemini calls are for `npm start` only; production uses the Cloudflare Worker.
  values.REACT_APP_GEMINI_API_KEY = command === 'serve' ? env.REACT_APP_GEMINI_API_KEY : '';

  return Object.fromEntries(
    Object.entries(values).map(([name, value]) => [`process.env.${name}`, JSON.stringify(value || '')])
  );
}

export default defineConfig(({ command, mode }) => ({
  plugins: [react()],
  define: publicDefines(loadEnv(mode, process.cwd(), ''), command),
  server: { port: 3000 },
  build: {
    outDir: 'build',
    // Signage runs on FireTV, whose browser can lag behind desktop Chrome.
    target: ['es2020', 'chrome87', 'safari14', 'firefox78', 'edge88'],
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: './src/setupTests.js',
  },
}));
