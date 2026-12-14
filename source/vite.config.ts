import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteSingleFile } from 'vite-plugin-singlefile';
export default defineConfig({ define: { __BUILD_ID__: JSON.stringify('bc' + Date.now().toString(36)) }, plugins: [react(), viteSingleFile()], build: { chunkSizeWarningLimit: 2000, assetsInlineLimit: 100000000 } });
