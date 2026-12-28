#!/usr/bin/env node
// Netlify runs this before every deploy (see netlify.toml); run it yourself with
// `node scripts/check-site.mjs`. It fails if a page, stylesheet or script points
// at a local file that doesn't exist, and lists images nothing uses any more.
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP_DIRS = new Set(['.git', 'node_modules', 'scripts', '.vscode']);

const walk = (dir) =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (name === '.DS_Store') return [];
    if (statSync(path).isDirectory()) return SKIP_DIRS.has(name) ? [] : walk(path);
    return [path];
  });

const files = walk(ROOT);
const byExt = (ext) => files.filter((f) => f.endsWith(ext));

const PATTERNS = {
  '.html': [/\s(?:src|href)="([^"]+)"/g],
  '.css': [/url\(\s*['"]?([^'")]+)['"]?\s*\)/g],
  '.js': [/\bimport\s[^'"]*['"]([^'"]+)['"]/g, /\bfrom\s+['"]([^'"]+)['"]/g],
};

const isLocal = (ref) => !/^(?:[a-z]+:|\/\/|#|data:)/i.test(ref);

const missing = [];
const used = new Set();

for (const [ext, patterns] of Object.entries(PATTERNS)) {
  for (const file of byExt(ext)) {
    const source = readFileSync(file, 'utf8')
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/url\(\s*"data:[^"]*"\s*\)|url\(\s*'data:[^']*'\s*\)/g, '');
    for (const pattern of patterns) {
      for (const [, raw] of source.matchAll(pattern)) {
        if (!isLocal(raw)) continue;
        const ref = decodeURI(raw.split(/[?#]/)[0]);
        if (!ref) continue;
        let target = ref.startsWith('/') ? join(ROOT, ref) : resolve(dirname(file), ref);
        if (existsSync(target) && statSync(target).isDirectory()) target = join(target, 'index.html');
        if (existsSync(target)) used.add(target);
        else missing.push(`${relative(ROOT, file)} → ${raw}`);
      }
    }
  }
}

const unusedImages = files
  .filter((f) => relative(ROOT, f).startsWith(join('src', 'img')) && !used.has(f))
  .map((f) => relative(ROOT, f));

if (unusedImages.length) {
  console.warn(`Unused images (safe to delete):\n  ${unusedImages.join('\n  ')}\n`);
}

if (missing.length) {
  console.error(`Broken references:\n  ${missing.join('\n  ')}`);
  process.exit(1);
}

console.log(`All local references resolve (${used.size} files checked).`);
