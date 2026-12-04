import fs from 'node:fs';
import path from 'node:path';

const ROOTS = ['src', 'public', 'index.html', 'functions', 'server'];
const PATTERN = /ilimitad|registro oficial|aprobado|prueba real|CONFIGURAR_/i;
const TEXT_EXTS = new Set(['.ts', '.tsx', '.js', '.mjs', '.html', '.css', '.txt', '.svg', '.json']);

const hits = [];

function scan(entryPath) {
  if (!fs.existsSync(entryPath)) return;
  const stat = fs.statSync(entryPath);
  if (stat.isDirectory()) {
    for (const child of fs.readdirSync(entryPath)) {
      scan(path.join(entryPath, child));
    }
    return;
  }
  const ext = path.extname(entryPath).toLowerCase();
  if (!TEXT_EXTS.has(ext) && path.basename(entryPath) !== '_redirects' && path.basename(entryPath) !== '_headers') {
    return;
  }
  const content = fs.readFileSync(entryPath, 'utf8');
  const lines = content.split(/\r?\n/);
  lines.forEach((line, idx) => {
    const match = line.match(PATTERN);
    if (match) {
      hits.push(`${entryPath}:${idx + 1}: matched "${match[0]}"`);
    }
  });
}

for (const root of ROOTS) {
  scan(path.resolve(process.cwd(), root));
}

if (hits.length > 0) {
  console.error('Forbidden terms found:\n' + hits.join('\n'));
  process.exit(1);
}

console.log('check-forbidden: 0 matches across src, public, index.html, functions, server.');
