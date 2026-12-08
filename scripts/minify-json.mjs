// The deploy server throttles by line count, so every JSON asset ships as a
// single minified line. Runs on dist/ after vite build; the source files in
// public/ stay pretty-printed for editing.
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const roots = ['dist', 'dist/i18n', 'dist/research'];
let count = 0;
for (const root of roots) {
  for (const file of readdirSync(root).filter((f) => f.endsWith('.json'))) {
    const path = join(root, file);
    writeFileSync(path, JSON.stringify(JSON.parse(readFileSync(path, 'utf8'))));
    count += 1;
  }
}
console.log(`minified ${count} JSON file(s) in dist/`);
