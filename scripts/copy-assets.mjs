import { cp, mkdir, readFile, writeFile } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const source = new URL('node_modules/@excalidraw/excalidraw/', root);
const output = new URL('public/excalidraw-assets/', root);
await mkdir(output, { recursive: true });
await cp(new URL('dist/prod/fonts/', source), output, { recursive: true });
// Keep upstream's notice accessible in the deployed website as well.
await writeFile(new URL('EXCALIDRAW-LICENSE.txt', output), await readFile(new URL('EXCALIDRAW-LICENSE.txt', root)));
console.log('Copied Excalidraw fonts and license for local hosting.');
