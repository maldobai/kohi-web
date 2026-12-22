import { Component, computed, inject, viewChild } from '@angular/core';

import { SessionStore } from '../../core/session-store';
import { sceneUrl } from '../../domain/environment';
import { Panorama } from './panorama';
import { ViewControls } from './view-controls';

@Component({
  selector: 'kohi-backdrop',
  templateUrl: './backdrop.html',
  styleUrl: './backdrop.css',
  imports: [Panorama],
})
export class Backdrop {
  protected readonly panorama = viewChild(Panorama);
  protected readonly session = inject(SessionStore);
  protected readonly controls = inject(ViewControls);
  protected readonly still = computed(() =>
    sceneUrl(this.session.scene().id, this.session.light()),
  );
  protected readonly weather = computed(() => {
    if (this.session.config().snow) return 'snow';
    if (this.session.config().rain) return 'rain';
    return 'clear';
  });

  // Stable offsets keep the same flakes throughout a countdown.
  protected readonly particles = Array.from({ length: 130 }, (_, i) => ({
    x: (i * 67.478) % 100,
    y: (i * 19.193) % 100,
    delay: -(i * 0.763) % 12,
    speed: (i * 0.487) % 1,
    depth: (i * 0.2743) % 1,
  }));
}
