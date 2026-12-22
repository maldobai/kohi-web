import { Component, Input, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { MAX_STEPS } from '../../domain/library';
import type { Routine, Step } from '../../domain/models';
import { icons } from '../../shared/icons';
import { buildRoutine, createDraft, newStep } from './routine-draft';

@Component({
  selector: 'kohi-routine-editor',
  templateUrl: './routine-editor.html',
  styleUrl: './routine-editor.css',
  imports: [LucideDynamicIcon, FormsModule],
})
export class RoutineEditor {
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;

  protected readonly maxSteps = MAX_STEPS;
  protected error = '';
  protected draft = createDraft();

  @Input() set source(routine: Routine | undefined) {
    this.draft = createDraft(routine, !!routine && !this.session.isCustom(routine.id));
  }

  protected add(kind: Step['kind']) {
    if (this.draft.steps.length < MAX_STEPS) this.draft.steps.push(newStep(kind));
  }

  protected move(index: number, direction: 1 | -1) {
    const steps = this.draft.steps;
    const target = index + direction;
    if (!steps[target]) return;
    [steps[index], steps[target]] = [steps[target], steps[index]];
  }

  protected remove(index: number) {
    if (this.draft.steps.length > 1) this.draft.steps.splice(index, 1);
  }

  protected saveRoutine() {
    const routine = buildRoutine(this.draft);
    if (!routine) {
      this.error =
        'Name each step, include a focus block and use durations from 1 second to 24 hours.';
      return;
    }
    this.session.saveRoutine(routine);
    this.dialogs.select(routine);
  }
}
