import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

function copyStaticAssetsPlugin() {
  const staticFiles = ['manifest.webmanifest', 'sw.js'];
  const staticDirs = ['icons', 'data'];
  return {
    name: 'copy-static-assets',
    closeBundle() {
      const distDir = path.resolve(process.cwd(), 'dist');
      if (!fs.existsSync(distDir)) return;
      for (const file of staticFiles) {
        const src = path.resolve(process.cwd(), file);
        if (fs.existsSync(src)) {
          fs.copyFileSync(src, path.join(distDir, file));
        }
      }
      for (const dir of staticDirs) {
        const src = path.resolve(process.cwd(), dir);
        if (fs.existsSync(src)) {
          fs.cpSync(src, path.join(distDir, dir), { recursive: true });
        }
      }
    }
  };
}

export default defineConfig({
  base: './',
  plugins: [copyStaticAssetsPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true
  },
  server: {
    port: 4173
  }
});
