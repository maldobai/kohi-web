import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { formatCountdown, parseDuration } from '../../domain/time';
import { canResize } from '../../domain/timer';

@Component({
  selector: 'kohi-duration-editor',
  templateUrl: './duration-editor.html',
  imports: [FormsModule],
})
export class DurationEditor {
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly formatCountdown = formatCountdown;
  protected readonly adjustments = [-10, -5, -1, 1, 5, 10].map((minutes) => {
    const amount = Math.abs(minutes);
    const operation = minutes > 0 ? 'Add' : 'Subtract';
    return { minutes, label: operation + ' ' + amount + (amount === 1 ? ' minute' : ' minutes') };
  });
  protected value = formatCountdown(this.session.step().seconds);
  protected error = '';

  protected adjust(minutes: number) {
    this.session.adjust(minutes);
    this.value = formatCountdown(this.session.step().seconds);
    this.error = '';
  }

  protected save() {
    const seconds = parseDuration(this.value);
    if (seconds === null || !canResize(this.session.clock(), seconds, Date.now())) {
      this.error = 'Choose a time longer than the elapsed time, up to 24 hours.';
      return;
    }
    this.session.send({ seconds });
    this.dialogs.close();
  }
}
