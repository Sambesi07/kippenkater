import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';

/** Schreibt nach dem Bauen den Offline-Speicher mit der genauen Dateiliste. Neue Dateien ergeben automatisch eine neue Version. */
function offline(): Plugin {
  let ziel = 'dist';
  return {
    name: 'offline', apply: 'build', configResolved: (c) => { ziel = join(c.root, c.build.outDir); },
    closeBundle() {
      const alle = (o: string): string[] => readdirSync(o).flatMap((n) => { const p = join(o, n); return statSync(p).isDirectory() ? alle(p) : [p]; });
      const dateien = alle(ziel).filter((p) => !p.endsWith('sw.js')), h = createHash('sha256'); dateien.forEach((p) => h.update(p).update(readFileSync(p)));
      const liste = Object.fromEntries(dateien.map((p) => ['./' + relative(ziel, p).replaceAll('\\', '/').replace(/^index\.html$/, ''), createHash('sha256').update(readFileSync(p)).digest('hex').slice(0, 16)]));
      writeFileSync(join(ziel, 'sw.js'), readFileSync('sw.vorlage.js', 'utf8').replace('__LISTE__', () => JSON.stringify(liste)).replace('__VERSION__', h.digest('hex').slice(0, 12)));
    },
  };
}
const stand = new Date().toLocaleString('de-DE', { day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' });
export default defineConfig({ base: './', define: { __STAND__: JSON.stringify(stand) }, plugins: [react(), offline()], build: { target: 'es2022', assetsInlineLimit: 0 } });
