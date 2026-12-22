import { Component, computed, inject } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { formatDuration } from '../../domain/time';
import { LiquidGlass } from '../../shared/liquid-glass';
import { icons } from '../../shared/icons';

@Component({
  selector: 'kohi-ambience-bar',
  templateUrl: './ambience-bar.html',
  styleUrl: './ambience-bar.css',
  imports: [LiquidGlass, LucideDynamicIcon],
})
export class AmbienceBar {
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;

  protected readonly formatDuration = formatDuration;
  protected readonly focusedTime = computed(() => {
    const wholeMinutes = Math.floor(this.session.today().seconds / 60);
    return formatDuration(wholeMinutes * 60);
  });
}
