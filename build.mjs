import { mkdir, copyFile, readFile, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const required = ['index.html', 'app.js', 'styles.css', 'manifest.webmanifest', 'icon.svg', 'sw.js'];

for (const file of required) {
  const full = path.join(root, file);
  if (!existsSync(full)) {
    throw new Error(`Required file missing at repository root: ${file}`);
  }
}

const app = await readFile(path.join(root, 'app.js'), 'utf8');
const staticTests = [
  ['Transformation Engine title', app.includes('The Transformation Engine')],
  ['Upper Push workout', app.includes('Upper Push')],
  ['Cardio/Swim workout', app.includes('Cardio/Swim')],
  ['CSV export function', app.includes('csvCalendarText')],
  ['variance log function', app.includes('Variance log')],
];

const failed = staticTests.filter(([, passed]) => !passed);
if (failed.length) {
  throw new Error(`Static self-tests failed: ${failed.map(([name]) => name).join(', ')}`);
}

if (process.argv.includes('--test-only')) {
  console.log('Static self-tests passed.');
  process.exit(0);
}

const dist = path.join(root, 'dist');
await rm(dist, { recursive: true, force: true });
await mkdir(dist, { recursive: true });

for (const file of required) {
  await copyFile(path.join(root, file), path.join(dist, file));
}

console.log('Static self-tests passed.');
console.log('Static build complete: dist/');
