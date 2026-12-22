import { Component, Injectable, computed, inject, signal } from '@angular/core';
import { DomSanitizer } from '@angular/platform-browser';
import { LucideDynamicIcon } from '@lucide/angular';

import { youtubeEmbed } from '../../domain/youtube';
import { icons } from '../../shared/icons';

interface Selection {
  title: string;
  url: string;
}

@Injectable({ providedIn: 'root' })
export class VideoSelection {
  private readonly selected = signal<Selection | null>(null);
  readonly current = this.selected.asReadonly();

  show(title: string, url: string) {
    if (youtubeEmbed(url)) this.selected.set({ title, url });
  }

  close() {
    this.selected.set(null);
  }
}

@Component({
  selector: 'kohi-video-player',
  imports: [LucideDynamicIcon],
  templateUrl: './video-player.html',
  styleUrl: './video-player.css',
})
export class VideoPlayer {
  protected readonly icons = icons;
  protected readonly selection = inject(VideoSelection);
  private readonly sanitizer = inject(DomSanitizer);

  protected readonly source = computed(() => {
    const item = this.selection.current();
    if (!item) return null;
    const embed = youtubeEmbed(item.url);
    // Only the fixed privacy-enhanced host and normalized content IDs cross
    // Angular's resource-URL boundary. The original text never reaches the frame.
    return embed ? this.sanitizer.bypassSecurityTrustResourceUrl(embed) : null;
  });
}
