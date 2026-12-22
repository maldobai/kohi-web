import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { MAX_GOAL_MINUTES, themes } from '../../domain/library';
import { icons } from '../../shared/icons';

@Component({
  selector: 'kohi-settings-panel',
  templateUrl: './settings-panel.html',
  styleUrl: './settings-panel.css',
  imports: [LucideDynamicIcon, FormsModule],
})
export class SettingsPanel {
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;

  protected readonly themes = themes;
  protected minutes = this.session.config().goal;
  protected error = '';
  protected saveGoal() {
    if (!Number.isInteger(this.minutes) || this.minutes < 1 || this.minutes > MAX_GOAL_MINUTES) {
      this.error = 'Choose a daily goal from 1 to 1,440 minutes.';
      return;
    }
    this.session.updateSettings({ goal: this.minutes });
    this.dialogs.close();
  }
}
