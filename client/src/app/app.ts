import { Component, HostListener, inject } from '@angular/core';
import { LucideDynamicIcon } from '@lucide/angular';

import { SessionStore } from './core/session-store';
import { DialogHost } from './dialogs/dialog-host';
import { Dialogs } from './dialogs/dialogs';
import { AmbienceBar } from './features/environment/ambience-bar';
import { Backdrop } from './features/environment/backdrop';
import { DragLook } from './features/environment/drag-look';
import { ViewControls } from './features/environment/view-controls';
import { FocusTimer } from './features/focus/focus-timer';
import { VideoPlayer, VideoSelection } from './features/music/video-player';
import { ScheduleBar } from './features/schedule/schedule-bar';
import { LiquidGlass } from './shared/liquid-glass';
import { icons } from './shared/icons';

@Component({
  selector: 'kohi-app',
  templateUrl: './app.html',
  styleUrl: './app.css',
  imports: [
    LiquidGlass,
    LucideDynamicIcon,
    Backdrop,
    FocusTimer,
    AmbienceBar,
    ScheduleBar,
    DialogHost,
    DragLook,
    VideoPlayer,
  ],
})
export class App {
  protected readonly video = inject(VideoSelection);
  protected readonly view = inject(ViewControls);
  protected readonly session = inject(SessionStore);
  protected readonly dialogs = inject(Dialogs);
  protected readonly icons = icons;
  protected compact = false;
  protected full = !!document.fullscreenElement;
  protected canExpand = !!document.fullscreenEnabled;

  @HostListener('document:visibilitychange')
  @HostListener('window:pageshow')
  wake() {
    this.session.tick();
  }

  @HostListener('document:fullscreenchange')
  resized() {
    this.full = !!document.fullscreenElement;
  }

  @HostListener('document:keydown', ['$event'])
  handleKeydown(event: KeyboardEvent) {
    if (
      event.defaultPrevented ||
      event.repeat ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey ||
      this.dialogs.active()
    ) {
      return;
    }
    if (event.key === 'Escape') this.compact = false;
    if (event.code === 'Space' && !(event.target instanceof HTMLButtonElement)) {
      event.preventDefault();
      this.session.send('toggle');
    }
  }

  protected async fullscreen() {
    try {
      if (this.full) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      this.canExpand = false;
    }
  }
}
