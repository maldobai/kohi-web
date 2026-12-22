import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  signal,
  viewChild,
} from '@angular/core';

import { SessionStore } from '../../core/session-store';
import { panoramaUrl } from '../../domain/viewpoint';
import { weatherClip } from '../../domain/window-projection';
import { ViewControls } from './view-controls';
import { PanoramaRenderer } from './panorama-renderer';

@Component({
  selector: 'kohi-panorama',
  template: `
    <canvas
      #screen
      aria-hidden="true"
      (webglcontextlost)="fallback.set(true)"
      [class.ready]="ready() && !fallback()"
    ></canvas>
    @if (fallback() && ready()) {
      <div
        class="strip"
        [style.background-image]="'url(' + url() + ')'"
        [style.background-size]="'auto ' + height() + 'px'"
        [style.background-position]="position()"
      ></div>
    }
    @if (failed()) {
      <p role="status">Panorama unavailable. Showing the still view.</p>
    }
  `,
  styles: `
    :host,
    canvas,
    .strip {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
    }
    canvas {
      opacity: 0;
      transition: opacity 0.24s;
    }
    canvas.ready {
      opacity: 1;
    }
    .strip {
      background-repeat: repeat-x;
    }
    p {
      position: absolute;
      top: 15%;
      left: 50%;
      transform: translateX(-50%);
      background: #101016aa;
      padding: 8px;
      border-radius: 12px;
    }
  `,
})
export class Panorama {
  private readonly session = inject(SessionStore);
  private readonly controls = inject(ViewControls);
  private readonly screen = viewChild.required<ElementRef<HTMLCanvasElement>>('screen');
  private readonly size = signal({ width: 0, height: 0 });
  private readonly textureRatio = signal(3);
  private renderer?: PanoramaRenderer;
  protected readonly fallback = signal(false);
  protected readonly failed = signal(false);
  protected readonly ready = signal(false);
  protected readonly url = computed(() =>
    panoramaUrl(this.session.scene().id, this.session.light()),
  );
  readonly clip = computed(() =>
    weatherClip(
      this.session.scene().id,
      this.controls.view(),
      this.size(),
      this.fallback() ? this.textureRatio() : undefined,
    ),
  );

  // Keep horizontal panning available when the device has no WebGL context.
  protected readonly height = computed(() => this.size().height * 1.42 * this.controls.view().zoom);
  protected readonly position = computed(() => {
    const view = this.controls.view();
    const x = (view.yaw / 360) * this.height() * this.textureRatio();
    return 'calc(50% - ' + x + 'px) ' + (50 - view.pitch * 2.5) + '%';
  });

  constructor() {
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const screen = this.screen().nativeElement;
      try {
        this.renderer = new PanoramaRenderer(screen);
      } catch {
        this.fallback.set(true);
      }
      const observer = new ResizeObserver(([entry]) => {
        this.size.set({ width: entry.contentRect.width, height: entry.contentRect.height });
      });
      observer.observe(screen);
      destroy.onDestroy(() => {
        observer.disconnect();
        this.renderer?.destroy();
      });
    });

    effect((onCleanup) => {
      const image = new Image();
      this.ready.set(false);
      this.failed.set(false);
      image.onload = () => {
        this.textureRatio.set(image.naturalWidth / image.naturalHeight);
        this.renderer?.upload(image);
        this.ready.set(true);
      };
      image.onerror = () => this.failed.set(true);
      image.src = this.url();
      onCleanup(() => {
        image.onload = null;
        image.onerror = null;
      });
    });

    effect((onCleanup) => {
      if (!this.ready() || this.fallback()) return;
      const { width, height } = this.size();
      const camera = this.controls.view();
      const frame = requestAnimationFrame(() => this.renderer?.draw(camera, width, height));
      onCleanup(() => cancelAnimationFrame(frame));
    });
  }
}
