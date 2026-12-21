#!/usr/bin/env node
/**
 * Empaquetador autocontenido para "Marco en el Parque" (sin dependencias externas).
 * Genera dist/marco-en-el-parque.html con HTML + CSS + JS + todos los SVG inline,
 * listo para abrir haciendo doble clic directamente en Chrome sin servidor local.
 *
 * Uso: node build_singlefile.js
 */

'use strict';

const fs = require('fs');
const path = require('path');

const ROOT = __dirname;

const JS_ORDER = [
  'js/config.js',
  'js/levels.js',
  'js/audio.js',
  'js/input.js',
  'js/entities.js',
  'js/renderer.js',
  'js/main.js',
];

function loadSvgDataUris() {
  const spritesDir = path.join(ROOT, 'assets', 'sprites');
  const map = new Map();
  for (const file of fs.readdirSync(spritesDir).sort()) {
    if (!file.endsWith('.svg')) continue;
    const svgContent = fs.readFileSync(path.join(spritesDir, file), 'utf8').trim();
    const b64 = Buffer.from(svgContent, 'utf8').toString('base64');
    const dataUri = `data:image/svg+xml;base64,${b64}`;
    map.set(`./assets/sprites/${file}`, dataUri);
    map.set(`assets/sprites/${file}`, dataUri);
  }
  return map;
}

function replaceSpritePaths(text, svgMap) {
  let out = text;
  for (const [relPath, dataUri] of svgMap.entries()) {
    out = out.split(relPath).join(dataUri);
  }
  return out;
}

function stripModuleSyntax(source) {
  return source
    // Eliminar imports ES6 locales (soporta imports multilínea)
    .replace(/^import\s+[\s\S]*?from\s+['"][^'"]+['"];?\r?\n?/gm, '')
    // Convertir exports nombrados en declaraciones normales dentro del IIFE
    .replace(/^export\s+(?=(const|let|var|function|class)\b)/gm, '')
    .trim();
}

function buildBundleJs(svgMap) {
  const parts = [
    '(() => {',
    "  'use strict';",
  ];

  for (const relFile of JS_ORDER) {
    const absPath = path.join(ROOT, relFile);
    const raw = fs.readFileSync(absPath, 'utf8');
    const transformed = replaceSpritePaths(stripModuleSyntax(raw), svgMap);
    parts.push(`\n  /* === ${relFile} === */\n${transformed}\n`);
  }

  parts.push('})();');
  return parts.join('\n').replace(/<\/script>/gi, '<\\/script>');
}

function main() {
  const svgMap = loadSvgDataUris();
  const htmlRaw = fs.readFileSync(path.join(ROOT, 'index.html'), 'utf8');
  const cssRaw = fs
    .readFileSync(path.join(ROOT, 'css', 'styles.css'), 'utf8')
    .replace(/<\/style>/gi, '<\\/style>');
  const jsBundle = buildBundleJs(svgMap);

  let html = replaceSpritePaths(htmlRaw, svgMap);

  const cssLinkRe = /<link\s+rel=["']stylesheet["']\s+href=["']\.\/css\/styles\.css["']\s*\/?>/i;
  if (!cssLinkRe.test(html)) {
    throw new Error('No se encontró el enlace a ./css/styles.css en index.html');
  }
  html = html.replace(cssLinkRe, () => `<style>\n${cssRaw}\n  </style>`);

  const scriptTagRe = /<script\s+type=["']module["']\s+src=["']\.\/js\/main\.js["']\s*><\/script>/i;
  if (!scriptTagRe.test(html)) {
    throw new Error('No se encontró la carga de ./js/main.js en index.html');
  }
  html = html.replace(scriptTagRe, () => `<script>\n${jsBundle}\n  </script>`);

  const distDir = path.join(ROOT, 'dist');
  fs.mkdirSync(distDir, { recursive: true });
  const outPath = path.join(distDir, 'marco-en-el-parque.html');
  fs.writeFileSync(outPath, html, 'utf8');

  const sizeKb = (Buffer.byteLength(html, 'utf8') / 1024).toFixed(1);
  const spriteCount = svgMap.size / 2;
  console.log(`Generado: ${path.relative(ROOT, outPath)} (${sizeKb} KB, ${spriteCount} SVGs inline)`);
}

main();
