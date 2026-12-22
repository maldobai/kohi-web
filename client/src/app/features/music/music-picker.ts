import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { youtubeUrl } from '../../domain/youtube';
import { icons } from '../../shared/icons';

@Component({
  selector: 'kohi-music-picker',
  templateUrl: './music-picker.html',
  imports: [LucideDynamicIcon, FormsModule],
})
export class MusicPicker {
  protected readonly session = inject(SessionStore);
  protected readonly icons = icons;

  protected readonly youtubeUrl = youtubeUrl;
  protected videoInput = this.session.config().youtube;
  protected forgetVideo() {
    this.videoInput = '';
    this.session.updateSettings({ youtube: '' });
  }
}
