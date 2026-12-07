import { cp, access, writeFile } from 'node:fs/promises';
import { exercises } from '../public/exercises.js';

const source = new URL('../public/', import.meta.url);
const output = new URL('../dist/', import.meta.url);
const files = ['index.html', 'styles.css', 'app.js', 'model.js', 'exercises.js', 'assets/mark.svg', 'assets/hero.jpg'];
for (const id of Object.keys(exercises)) {
  files.push(`assets/${id}.svg`, `assets/${id}.mp4`, `assets/${id}.vtt`);
}
await Promise.all(files.map(file => access(new URL(file, source))));
await cp(source, output, { recursive: true });
await writeFile(new URL('.nojekyll', output), '');
console.log('Website ready in dist/');
