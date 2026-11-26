import { cpSync, existsSync, mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const serverRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const sourceRoot = path.join(serverRoot, 'src', 'generated');
const destinationRoot = path.join(serverRoot, 'dist', 'generated');

mkdirSync(destinationRoot, { recursive: true });

for (const name of ['prisma', 'prisma-test']) {
  const source = path.join(sourceRoot, name);
  if (!existsSync(source)) {
    console.log(`Skipping ${name}: not generated`);
    continue;
  }
  cpSync(source, path.join(destinationRoot, name), { recursive: true });
  console.log(`Copied ${name} to dist/generated/${name}`);
}
