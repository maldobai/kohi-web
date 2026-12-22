import { Injectable, inject, signal } from '@angular/core';

import { SessionStore } from '../core/session-store';
import type { Routine } from '../domain/models';

const titles = {
  environment: 'Environment',
  music: 'Study music',
  task: 'Focus task',
  duration: 'Step duration',
  schedule: 'Session plan',
  routines: 'Routines',
  settings: 'Settings',
  history: 'History',
};

type Panel =
  | { kind: keyof typeof titles; title: string }
  | { kind: 'edit'; title: string; routine?: Routine }
  | { kind: 'switch'; title: string; routine: Routine };

@Injectable({ providedIn: 'root' })
export class Dialogs {
  private readonly session = inject(SessionStore);
  private readonly panel = signal<Panel | null>(null);
  readonly active = this.panel.asReadonly();

  open(kind: keyof typeof titles) {
    this.panel.set({ kind, title: titles[kind] });
  }

  close() {
    this.panel.set(null);
  }

  edit(routine?: Routine) {
    const editing = routine && this.session.isCustom(routine.id);
    this.panel.set({ kind: 'edit', title: editing ? 'Edit routine' : 'New routine', routine });
  }

  select(routine: Routine) {
    if (this.session.running() || this.session.clock().status === 'paused') {
      this.panel.set({ kind: 'switch', title: 'Switch routines?', routine });
      return;
    }
    this.confirmSwitch(routine);
  }

  confirmSwitch(routine: Routine) {
    this.session.send({ routine });
    this.close();
  }
}
