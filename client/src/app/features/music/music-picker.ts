import { Component, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { youtubeUrl } from '../../domain/youtube';
import { icons } from '../../shared/icons';
import { ArtistPicks } from './artist-picks';
import { VideoSelection } from './video-player';

@Component({
  selector: 'kohi-music-picker',
  templateUrl: './music-picker.html',
  styleUrl: './music-picker.css',
  imports: [LucideDynamicIcon, FormsModule, ArtistPicks],
})
export class MusicPicker {
  protected readonly session = inject(SessionStore);
  protected readonly icons = icons;
  private readonly selection = inject(VideoSelection);
  private readonly dialogs = inject(Dialogs);
  protected readonly youtubeUrl = youtubeUrl;
  protected videoInput = this.session.config().youtube;
  protected artists = !!this.selection.current();

  protected chooseTrack(id: string) {
    this.selection.close();
    this.session.updateSettings({ music: id });
  }

  protected showVideo(link: string) {
    this.session.updateSettings({ music: '' });
    this.selection.show('YouTube', link);
    this.dialogs.close();
  }

  protected forgetVideo() {
    this.videoInput = '';
    this.session.updateSettings({ youtube: '' });
  }
}
