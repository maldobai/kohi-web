import { Component, computed, effect, inject } from '@angular/core';
import { Title } from '@angular/platform-browser';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { formatCountdown } from '../../domain/time';
import { LiquidGlass } from '../../shared/liquid-glass';
import { icons } from '../../shared/icons';
import { MoveTimer } from './move-timer';

@Component({
  selector: 'kohi-focus-timer',
  templateUrl: './focus-timer.html',
  styleUrl: './focus-timer.css',
  imports: [LiquidGlass, LucideDynamicIcon, MoveTimer],
})
export class FocusTimer {
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;

  protected readonly formatCountdown = formatCountdown;
  protected readonly active = computed(
    () => this.session.running() || this.session.clock().status === 'paused',
  );
  protected readonly focusCount = computed(
    () => this.session.steps().filter((step) => step.kind === 'focus').length,
  );
  protected readonly focusPosition = computed(() => {
    const currentIndex = this.session.clock().index;
    return this.session
      .steps()
      .slice(0, currentIndex + 1)
      .filter((step) => step.kind === 'focus').length;
  });

  protected readonly label = computed(() => {
    if (this.session.finished()) return 'Routine complete';
    if (this.session.clock().status === 'paused') return 'Paused';
    return this.session.step().name;
  });

  protected readonly action = computed(() => {
    switch (this.session.clock().status) {
      case 'running':
        return 'Pause';
      case 'finished':
        return 'Start again';
      case 'paused':
        return 'Resume';
      case 'ready':
        return 'Start ' + this.session.step().kind;
    }
  });

  constructor() {
    const title = inject(Title);
    effect(() => {
      const time = formatCountdown(this.session.left());
      const text =
        this.session.clock().status === 'ready'
          ? 'Kōhī · Focus timer'
          : time + ' · ' + this.label() + ' · Kōhī';
      if (title.getTitle() !== text) title.setTitle(text);
    });
  }
}
