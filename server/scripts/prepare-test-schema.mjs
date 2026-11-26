import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

/**
 * SQLite does not support Prisma enums or native @db.* types. Tests use an
 * automatically derived schema so the production PostgreSQL schema remains
 * the single source of truth.
 */
const here = path.dirname(fileURLToPath(import.meta.url));
const source = path.resolve(here, '../prisma/schema.prisma');
const target = path.resolve(here, '../prisma/schema.test.prisma');

let schema = await readFile(source, 'utf8');
const enumNames = [...schema.matchAll(/^enum\s+(\w+)\s*\{[\s\S]*?^\}/gm)].map((match) => match[1]);
const enumValues = [
  ...[...schema.matchAll(/^enum\s+\w+\s*\{([\s\S]*?)^\}/gm)].flatMap((match) =>
    match[1]
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => /^\w+$/.test(line)),
  ),
];

schema = schema
  .replace(/provider = "postgresql"/, 'provider = "sqlite"')
  .replace(/^enum\s+\w+\s*\{[\s\S]*?^\}\n\n?/gm, '')
  .replace(/@db\.[A-Za-z0-9_(), ]+/g, '')
  .replace(/@default\(([A-Z_]+)\)/g, '@default("$1")');

for (const name of enumNames) {
  schema = schema.replace(new RegExp(`(\\s+)${name}(?=\\?|\\[\\]|\\s)`, 'g'), '$1String');
}

// SQLite defaults must be string literals for the former enum fields.
for (const value of enumValues) {
  schema = schema.replace(new RegExp(`@default\\((${value})\\)`, 'g'), '@default("$1")');
}

schema = schema.replace('output   = "../src/generated/prisma"', 'output   = "../src/generated/prisma-test"');
await writeFile(target, schema);
console.log(`Generated ${target} for tests (${enumNames.length} enums mapped to strings).`);
