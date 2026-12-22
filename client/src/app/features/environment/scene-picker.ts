import { TitleCasePipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { sceneUrl } from '../../domain/environment';
import { modes } from '../../domain/library';
import { icons } from '../../shared/icons';

@Component({
  selector: 'kohi-scene-picker',
  templateUrl: './scene-picker.html',
  styleUrl: './scene-picker.css',
  imports: [LucideDynamicIcon, FormsModule, TitleCasePipe],
})
export class ScenePicker {
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;

  protected readonly modes = modes;
  protected readonly sceneUrl = sceneUrl;
}
