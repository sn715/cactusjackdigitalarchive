// Builds the app into one self-contained page for publishing as a claude.ai artifact:
//   VITE_SHARE_BASE=<artifact url> npm run artifact   →  artifact/art-is-derivative.html
import { build } from 'vite';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';

const out = 'artifact/build';
await build({ base: './', logLevel: 'warn', build: { outDir: out, emptyOutDir: true, assetsInlineLimit: 1e9 } });

const html = readFileSync(`${out}/index.html`, 'utf8');
const file = (re) => readFileSync(`${out}/${html.match(re)[1].replace(/^\.\//, '')}`, 'utf8');
const js = file(/<script type="module"[^>]*src="([^"]+)"/);
const css = file(/<link rel="stylesheet"[^>]*href="([^"]+)"/);
if (/<\/script/i.test(js)) throw new Error('bundle contains </script>');

// The artifact host supplies doctype, charset and viewport, so emit only what goes in the page.
const page = `<title>Cactus Jack Digital Archive</title>
<style>:root{color-scheme:light}
${css}</style>
<div id="root"></div>
<script type="module">${js}</script>
`;
mkdirSync('artifact', { recursive: true });
writeFileSync('artifact/art-is-derivative.html', page);
console.log(`artifact/art-is-derivative.html  ${(page.length / 1024).toFixed(0)} KB`);
