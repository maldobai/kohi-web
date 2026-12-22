import { Component, computed, inject } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { summarizeWeek } from '../../domain/history';
import { formatDuration, formatLocalTime } from '../../domain/time';
import { icons } from '../../shared/icons';

@Component({
  selector: 'kohi-history-panel',
  templateUrl: './history-panel.html',
  styleUrl: './history-panel.css',
  imports: [LucideDynamicIcon],
})
export class HistoryPanel {
  protected readonly session = inject(SessionStore);
  protected readonly icons = icons;

  protected readonly formatDuration = formatDuration;
  protected readonly formatLocalTime = formatLocalTime;
  protected historyLimit = 50;
  protected readonly week = computed(() =>
    summarizeWeek(this.session.history(), this.session.midnight(), this.session.config().goal),
  );

  protected exportHistory() {
    const blob = new Blob([JSON.stringify(this.session.history(), null, 2)], {
      type: 'application/json',
    });
    const link = document.createElement('a');
    link.download = 'kohi-history.json';
    link.href = URL.createObjectURL(blob);
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  }
}
