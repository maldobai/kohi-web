import { Component, inject } from '@angular/core';
import { TitleCasePipe } from '@angular/common';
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
  imports: [TitleCasePipe, FormsModule, LucideDynamicIcon],
})
export class ScenePicker {
  protected readonly session = inject(SessionStore);
  private readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;
  protected readonly modes = modes;
  protected readonly sceneUrl = sceneUrl;
  protected readonly groups = ['Indoors', 'Outdoors'].map((name) => ({
    name,
    scenes: this.session.catalog.scenes.filter((scene) => scene.collection === name),
  }));

  protected christmas() {
    this.session.updateSettings({
      scene: 'winter',
      lighting: 'night',
      music: 'timber',
      snow: true,
      fire: true,
    });
    this.dialogs.close();
  }

  protected lateNight() {
    this.session.updateSettings({ lighting: 'night', music: 'lofi' });
    this.dialogs.close();
  }
}
