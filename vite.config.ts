import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv, type Plugin } from 'vite';

function requireLegalCuitPlugin(mode: string): Plugin {
  return {
    name: 'require-legal-cuit',
    buildStart() {
      if (mode !== 'production') return;
      const fileEnv = loadEnv(mode, process.cwd(), 'VITE_');
      const cuit = (process.env.VITE_LEGAL_CUIT || fileEnv.VITE_LEGAL_CUIT || '').trim();
      const forbiddenPrefix = 'CONFIG' + 'URAR';
      if (!cuit || cuit.toUpperCase().includes(forbiddenPrefix)) {
        this.error(
          'Production build blocked: VITE_LEGAL_CUIT must be set to a valid fiscal/CUIT identifier without placeholders.',
        );
      }
    },
  };
}

export default defineConfig(({ mode }) => ({
  plugins: [react(), tailwindcss(), requireLegalCuitPlugin(mode)],
  server: {
    host: '0.0.0.0',
    port: 5173,
    allowedHosts: true,
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    allowedHosts: true,
  },
}));
