import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

const isPublicWeb = process.env.VITE_PUBLIC_WEB === 'true';
const targetOutDir = isPublicWeb ? 'docs' : 'dist';

/**
 * Copia automáticamente los logos locales hacia el outDir y,
 * en la compilación web pública (docs/), elimina recursos del emprendimiento
 * y agrega .nojekyll para GitHub Pages.
 */
function customBuildPlugin() {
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
    name: 'jfinanzas-build-plugin',
    transformIndexHtml(html) {
      let out = html.replace(/<!-- GH_PAGES_REDIRECT_START -->[\s\S]*?<!-- GH_PAGES_REDIRECT_END -->\s*/g, '');
      if (isPublicWeb) {
        out = out.replace(/<title>.*?<\/title>/, '<title>Control de Gastos · JFinanzas</title>');
      }
      return out;
    },
    configureServer() {
      syncLogos(path.resolve(process.cwd(), 'public'));
    },
    closeBundle() {
      const outPath = path.resolve(process.cwd(), targetOutDir);
      syncLogos(outPath);

      if (isPublicWeb) {
        const removeIfExists = (rel) => {
          const full = path.join(outPath, rel);
          if (fs.existsSync(full)) fs.rmSync(full, { force: true });
        };
        removeIfExists('assets/julifor3d-logo.jpg');
        removeIfExists('assets/goals/tech3d.jpg');
        removeIfExists('assets/goals/empresa.jpg');
        fs.writeFileSync(path.join(outPath, '.nojekyll'), '');
      }
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [customBuildPlugin()],
  build: {
    outDir: targetOutDir,
    emptyOutDir: true,
    assetsInlineLimit: 0,
  },
});
