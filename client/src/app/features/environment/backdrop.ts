import { Component, inject } from '@angular/core';

import { SessionStore } from '../../core/session-store';
import { sceneUrl } from '../../domain/environment';

@Component({
  selector: 'kohi-backdrop',
  templateUrl: './backdrop.html',
  styleUrl: './backdrop.css',
})
export class Backdrop {
  protected readonly session = inject(SessionStore);

  protected readonly sceneUrl = sceneUrl;

  // Stable offsets prevent the rain from reshuffling as the clock updates.
  protected readonly raindrops = Array.from({ length: 100 }, (_, index) => ({
    x: (index * 67.478) % 100,
    delay: -(index * 0.763) % 4,
    speed: 0.8 + ((index * 0.487) % 1.2),
    opacity: 0.08 + ((index * 0.97) % 0.28),
  }));
}
