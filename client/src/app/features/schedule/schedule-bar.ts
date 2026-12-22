import { Component, computed, inject } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { formatDuration, formatLocalTime, totalSeconds } from '../../domain/time';
import { project } from '../../domain/timer';
import { LiquidGlass } from '../../shared/liquid-glass';
import { icons } from '../../shared/icons';
import { StepTrack } from '../../shared/step-track';

@Component({
  selector: 'kohi-schedule-bar',
  templateUrl: './schedule-bar.html',
  styleUrl: './schedule-bar.css',
  imports: [LiquidGlass, LucideDynamicIcon, StepTrack],
})
export class ScheduleBar {
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;
  protected readonly formatDuration = formatDuration;
  protected readonly totalSeconds = totalSeconds;
  protected readonly progress = computed(
    () => 1 - this.session.left() / this.session.step().seconds,
  );
  protected readonly next = computed(() => {
    const next = this.session.steps()[this.session.clock().index + 1];
    if (next) return next;
    return this.session.routine().repeat ? this.session.steps()[0] : null;
  });
  protected readonly endTime = computed(() => {
    const now = this.session.now();
    return formatLocalTime(project(this.session.clock(), now).end, now);
  });
}
