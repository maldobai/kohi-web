import { InjectionToken } from '@angular/core';

import { validRoutine } from '../domain/library';
import type { Catalog } from '../domain/models';

export const CATALOG = new InjectionToken<Catalog>('catalog');

export async function loadCatalog(): Promise<Catalog> {
  const response = await fetch('api/catalog.json');
  if (!response.ok) throw new Error('Could not load the Kōhī catalog');
  const catalog = (await response.json()) as Catalog;
  if (catalog.version !== 1 || !catalog.routines?.length || !catalog.routines.every(validRoutine)) {
    throw new Error('Incompatible catalog');
  }

  return catalog;
}
