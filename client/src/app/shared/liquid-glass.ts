import { DestroyRef, Directive, ElementRef, afterNextRender, inject } from '@angular/core';

// A rounded-rectangle distance field supplies Liqui's filter with the direction
// of the bend at each edge. Flat interior pixels are neutral red and green.
function edgeMap(width: number, height: number, radius: number): string | null {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) return null;
  const pixels = context.createImageData(width, height);
  const rim = Math.min(12, radius);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      const dx = x + 0.5 - Math.max(radius, Math.min(x + 0.5, width - radius));
      const dy = y + 0.5 - Math.max(radius, Math.min(y + 0.5, height - radius));
      const length = Math.hypot(dx, dy);
      const depth = radius - length;
      const gain = depth >= 0 && depth < rim && length > 0 ? (1 - depth / rim) ** 2 / length : 0;
      pixels.data[i] = 128 - 120 * dx * gain;
      pixels.data[i + 1] = 128 - 120 * dy * gain;
      pixels.data[i + 3] = 255;
    }
  }

  context.putImageData(pixels, 0, 0);
  return canvas.toDataURL();
}

/** Angular adapter for Liqui's cached SVG registry. Unsupported browsers retain the frosted surface. */
@Directive({ selector: '[kohiGlass]', host: { class: 'liqui-glass' } })
export class LiquidGlass {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroy = inject(DestroyRef);

  constructor() {
    afterNextRender(() => {
      if (
        !CSS.supports('backdrop-filter', 'url(#glass)') ||
        matchMedia('(prefers-reduced-transparency: reduce)').matches
      )
        return;
      let pending = 0;
      const observer = new ResizeObserver(() => {
        clearTimeout(pending);
        pending = window.setTimeout(() => this.refresh(), 100);
      });
      observer.observe(this.host);
      this.destroy.onDestroy(() => {
        observer.disconnect();
        clearTimeout(pending);
      });
    });
  }

  private async refresh() {
    // Keep the optional optics (including the package's React peer) out of the
    // initial Angular bundle. The CSS material also works without this chunk.
    const optics = await import('@liqui-design/glass').catch(() => null);
    if (!optics || this.destroy.destroyed) return;
    const { offsetWidth: w, offsetHeight: h } = this.host;
    if (!w || !h || w * h > 550000) return;
    const radius = Math.min(
      w / 2,
      h / 2,
      parseFloat(getComputedStyle(this.host).borderTopLeftRadius),
    );
    const mapHref = edgeMap(w, h, radius);
    if (!mapHref) return;
    const { id } = optics.ensureFilter({ w, h, mapHref, refraction: 18, dispersion: 0 });
    this.host.style.setProperty('--kohi-lens', 'url(#' + id + ')');
  }
}
