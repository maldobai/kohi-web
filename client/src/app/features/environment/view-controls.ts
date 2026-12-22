import { Injectable, signal } from '@angular/core';

import { INITIAL_VIEW, magnify, turn } from '../../domain/viewpoint';

/** The camera is local to the window. Looking around never changes the focus session. */
@Injectable({ providedIn: 'root' })
export class ViewControls {
  readonly exploring = signal(false);
  readonly showTimer = signal(true);
  private readonly camera = signal(INITIAL_VIEW);
  readonly view = this.camera.asReadonly();

  toggle() {
    this.exploring.update((active) => !active);
    this.showTimer.set(true);
  }

  reset() {
    this.camera.set(INITIAL_VIEW);
  }

  pan(horizontal: number, vertical: number) {
    this.camera.update((view) => turn(view, horizontal, vertical));
  }

  zoom(delta: number) {
    this.camera.update((view) => magnify(view, delta));
  }
}
