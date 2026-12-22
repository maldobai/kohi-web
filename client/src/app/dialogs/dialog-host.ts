import { Component, ElementRef, afterRenderEffect, inject, viewChild } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';

import { ScenePicker } from '../features/environment/scene-picker';
import { DurationEditor } from '../features/focus/duration-editor';
import { TaskEditor } from '../features/focus/task-editor';
import { HistoryPanel } from '../features/history/history-panel';
import { MusicPicker } from '../features/music/music-picker';
import { RoutineEditor } from '../features/routines/routine-editor';
import { RoutineList } from '../features/routines/routine-list';
import { ScheduleDetails } from '../features/schedule/schedule-details';
import { SettingsPanel } from '../features/settings/settings-panel';
import { LiquidGlass } from '../shared/liquid-glass';
import { icons } from '../shared/icons';
import { Dialogs } from './dialogs';

@Component({
  selector: 'kohi-dialog-host',
  templateUrl: './dialog-host.html',
  styleUrl: './dialog-host.css',
  imports: [
    LiquidGlass,
    LucideDynamicIcon,
    TaskEditor,
    DurationEditor,
    ScheduleDetails,
    RoutineList,
    RoutineEditor,
    ScenePicker,
    MusicPicker,
    SettingsPanel,
    HistoryPanel,
  ],
})
export class DialogHost {
  protected readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;
  private readonly popup = viewChild.required<ElementRef<HTMLDialogElement>>('popup');

  constructor() {
    // Focus only after Angular mounts the new content, including panel-to-panel navigation.
    afterRenderEffect(() => {
      const panel = this.dialogs.active();
      const modal = this.popup().nativeElement;
      if (!panel) {
        if (modal.open) modal.close();
        return;
      }

      if (!modal.open) modal.showModal();
      modal.scrollTop = 0;
      const field = modal.querySelector<HTMLInputElement>('[data-focus]');
      if (field) {
        field.focus();
        field.select();
      } else {
        modal.querySelector<HTMLButtonElement>('.close')?.focus({ preventScroll: true });
      }
      if (panel.kind === 'schedule')
        modal.querySelector('.active-step')?.scrollIntoView({ block: 'nearest' });
    });
  }
}
