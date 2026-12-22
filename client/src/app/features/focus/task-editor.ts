import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';

@Component({
  selector: 'kohi-task-editor',
  templateUrl: './task-editor.html',
  imports: [FormsModule],
})
export class TaskEditor {
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected task = this.session.clock().task;

  protected save() {
    this.session.setTask(this.task);
    this.dialogs.close();
  }
}
