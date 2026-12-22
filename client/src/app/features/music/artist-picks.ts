import { Component, inject } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from '../../core/session-store';
import { Dialogs } from '../../dialogs/dialogs';
import { pickUrl } from '../../domain/youtube';
import { icons } from '../../shared/icons';
import { VideoSelection } from './video-player';

@Component({
  selector: 'kohi-artist-picks',
  imports: [LucideDynamicIcon],
  templateUrl: './artist-picks.html',
  styleUrl: './artist-picks.css',
})
export class ArtistPicks {
  private readonly session = inject(SessionStore);
  private readonly selection = inject(VideoSelection);
  private readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;
  protected readonly picks = this.session.catalog.picks.map((pick) => ({
    ...pick,
    url: pickUrl(pick),
  }));

  protected watch(title: string, url: string) {
    this.session.updateSettings({ music: '' });
    this.selection.show(title, url);
    this.dialogs.close();
  }
}
