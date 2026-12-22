import { Component, inject } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { formatDuration, totalSeconds } from '../../domain/time';
import { icons } from '../../shared/icons';
import { StepTrack } from '../../shared/step-track';

@Component({
  selector: 'kohi-routine-list',
  templateUrl: './routine-list.html',
  imports: [LucideDynamicIcon, StepTrack],
})
export class RoutineList {
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;

  protected readonly formatDuration = formatDuration;
  protected readonly totalSeconds = totalSeconds;

  protected removeRoutine(id: string) {
    if (confirm('Delete this custom routine? Your history will be kept.')) {
      this.session.removeRoutine(id);
    }
  }
}
