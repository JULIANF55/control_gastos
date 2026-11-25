import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

/**
 * Copia automáticamente los logos que el usuario coloque en Referencias/logos/
 * hacia dist/logos/ y genera dist/logos/manifest.json para detección 100% offline.
 */
function customLogosPlugin() {
  const logosSrcDirs = [
    path.resolve(process.cwd(), 'Referencias', 'logos'),
    path.resolve(process.cwd(), 'referencias', 'logos'),
  ];

  const syncLogos = (targetDir) => {
    const srcDir = logosSrcDirs.find((dir) => fs.existsSync(dir));
    const manifest = {};
    const outLogosDir = path.join(targetDir, 'logos');
    fs.mkdirSync(outLogosDir, { recursive: true });

    if (srcDir) {
      const files = fs.readdirSync(srcDir).filter((f) => /\.(png|jpe?g|webp|svg)$/i.test(f));
      for (const file of files) {
        const key = path.parse(file).name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        fs.copyFileSync(path.join(srcDir, file), path.join(outLogosDir, file));
        manifest[key] = `./logos/${file}`;
      }
    }

    fs.writeFileSync(path.join(outLogosDir, 'manifest.json'), JSON.stringify(manifest, null, 2));
  };

  return {
    name: 'jfinanzas-custom-logos',
    configureServer() {
      syncLogos(path.resolve(process.cwd(), 'public'));
    },
    closeBundle() {
      syncLogos(path.resolve(process.cwd(), 'dist'));
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [customLogosPlugin()],
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    assetsInlineLimit: 0,
  },
});
