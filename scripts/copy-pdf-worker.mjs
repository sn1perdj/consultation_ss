import { cp, mkdir } from 'node:fs/promises';
const root = new URL('../', import.meta.url);
const target = new URL('public/vendor/pdfjs/', root);
await mkdir(target, { recursive: true });
await cp(new URL('node_modules/pdfjs-dist/build/pdf.worker.min.mjs', root), new URL('pdf.worker.min.mjs', target));
for (const directory of ['wasm', 'standard_fonts', 'cmaps']) {
  await cp(new URL(`node_modules/pdfjs-dist/${directory}/`, root), new URL(`${directory}/`, target), { recursive: true });
}
