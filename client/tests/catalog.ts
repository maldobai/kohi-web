import { readFileSync } from 'node:fs';
import type { Catalog } from '../src/app/domain/models.ts';

export const catalog: Catalog = JSON.parse(
  readFileSync(new URL('../generated/catalog.json', import.meta.url), 'utf8'),
);
