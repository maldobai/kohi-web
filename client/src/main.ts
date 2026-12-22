import { bootstrapApplication } from '@angular/platform-browser';
import { App, CATALOG } from './app/app';
import { validRoutine } from './app/domain/library';
import type { Catalog } from './app/domain/models';

async function launch() {
  const response = await fetch('api/catalog.json');
  if (!response.ok) throw new Error('Could not load the Kōhī catalog');
  const catalog = await response.json() as Catalog;
  if (catalog.version !== 1 || !catalog.routines?.length || !catalog.routines.every(validRoutine))
    throw new Error('Incompatible catalog');
  await bootstrapApplication(App, { providers: [{provide: CATALOG, useValue: catalog}] });
}
launch().catch(() => {
  const root = document.querySelector('kohi-app')!;
  root.textContent = 'Kōhī couldn’t load. Check your connection and ';
  const retry = document.createElement('button');
  retry.textContent = 'try again';
  retry.onclick = () => location.reload();
  root.append(retry);
});
