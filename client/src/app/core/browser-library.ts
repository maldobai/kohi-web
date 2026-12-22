import { DestroyRef, Injectable, inject, signal } from '@angular/core';

import { decode, defaults, type Library } from '../domain/library';
import { CATALOG } from './catalog';

const STORAGE_KEY = 'kohi.web.v1';

@Injectable({ providedIn: 'root' })
export class BrowserLibrary {
  private readonly catalog = inject(CATALOG);
  private readonly destroy = inject(DestroyRef);
  readonly unavailable = signal(false);

  load(): Library {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) return decode(saved, this.catalog);
    } catch {
      // Never replace an unreadable library with defaults on the next edit.
      this.unavailable.set(true);
    }
    return defaults(this.catalog);
  }

  save(library: Library) {
    if (this.unavailable()) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(library));
    } catch {
      this.unavailable.set(true);
    }
  }

  onExternalChange(receive: (library: Library) => void) {
    const handleChange = (event: StorageEvent) => {
      if (event.key !== STORAGE_KEY || !event.newValue) return;
      let library: Library;
      try {
        library = decode(event.newValue, this.catalog);
      } catch {
        this.unavailable.set(true);
        return;
      }
      receive(library);
    };
    window.addEventListener('storage', handleChange);
    this.destroy.onDestroy(() => window.removeEventListener('storage', handleChange));
  }
}
