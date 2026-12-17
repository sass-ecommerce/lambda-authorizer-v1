const esbuild = require('esbuild');
const fs = require('fs');

// Cada carpeta de src/ es una Lambda: src/<nombre>/index.ts → .build/<nombre>/index.js → <nombre>.zip
const entryPoints = fs
  .readdirSync('src', { withFileTypes: true })
  .filter((d) => d.isDirectory())
  .reduce((acc, { name }) => {
    acc[`${name}/index`] = `src/${name}/index.ts`;
    return acc;
  }, {});

esbuild
  .build({
    entryPoints,
    bundle: true,
    minify: true,
    sourcemap: true,
    target: 'node24',
    platform: 'node',
    outdir: '.build',
  })
  .catch(() => process.exit(1));
