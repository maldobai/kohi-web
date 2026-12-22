import { Component, computed, inject } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { formatDuration, formatLocalTime, totalSeconds } from '../../domain/time';
import { project } from '../../domain/timer';
import { icons } from '../../shared/icons';

@Component({
  selector: 'kohi-schedule-details',
  templateUrl: './schedule-details.html',
  imports: [LucideDynamicIcon],
})
export class ScheduleDetails {
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;

  protected readonly formatDuration = formatDuration;
  protected readonly totalSeconds = totalSeconds;
  private readonly times = computed(() => project(this.session.clock(), this.session.now()));

  protected stepStatus(index: number) {
    const clock = this.session.clock();
    if (index === clock.index && !this.session.finished()) return 'Current';
    const start = this.times().starts[index];
    if (start) return formatLocalTime(start, this.session.now());
    return clock.outcomes[index] ?? 'Past';
  }

  protected chooseStep(index: number) {
    if (index === this.session.clock().index && !this.session.finished()) {
      this.dialogs.open('duration');
      return;
    }
    this.session.send({ jump: index });
    this.dialogs.close();
  }
}
