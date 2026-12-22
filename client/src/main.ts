import { bootstrapApplication } from '@angular/platform-browser';
import { App } from './app/app';
import { CATALOG, loadCatalog } from './app/core/catalog';

async function launch() {
  const catalog = await loadCatalog();
  await bootstrapApplication(App, { providers: [{ provide: CATALOG, useValue: catalog }] });
}

launch().catch(() => {
  const root = document.querySelector('kohi-app')!;
  root.textContent = 'Kōhī couldn’t load. Check your connection and ';
  const retry = document.createElement('button');
  retry.textContent = 'try again';
  retry.onclick = () => location.reload();
  root.append(retry);
});
