import { Directive, ElementRef, afterNextRender, inject, DestroyRef } from '@angular/core';

import { clamp } from '../../domain/viewpoint';

/** Bound the timer to the usable space between the header and schedule. */
@Directive({
  selector: '[kohiMoveTimer]',
  host: {
    '(pointerdown)': 'grab($event)',
    '(pointermove)': 'move($event)',
    '(lostpointercapture)': 'release()',
    '(keydown)': 'key($event)',
    '(dblclick)': 'reset()',
    title: 'Drag timer · Double-click to center',
    'aria-label': 'Move timer with arrow keys. Press Home to center.',
  },
})
export class MoveTimer {
  private readonly handle = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly destroy = inject(DestroyRef);
  private origin?: { id: number; x: number; y: number };
  private x = 0;
  private y = 0;

  private get timer() {
    return this.handle.closest<HTMLElement>('.timer-group')!;
  }

  constructor() {
    afterNextRender(() => {
      const observer = new ResizeObserver(() => this.place(this.x, this.y));
      observer.observe(this.timer);
      observer.observe(this.timer.parentElement!);
      this.destroy.onDestroy(() => observer.disconnect());
    });
  }

  protected grab(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0) return;
    this.handle.setPointerCapture(event.pointerId);
    this.origin = { id: event.pointerId, x: event.clientX - this.x, y: event.clientY - this.y };
  }

  protected move(event: PointerEvent) {
    if (this.origin?.id !== event.pointerId) return;
    this.place(event.clientX - this.origin.x, event.clientY - this.origin.y);
  }

  protected release() {
    this.origin = undefined;
  }

  protected key(event: KeyboardEvent) {
    switch (event.key) {
      case 'ArrowLeft':
        this.place(this.x - 20, this.y);
        break;
      case 'ArrowRight':
        this.place(this.x + 20, this.y);
        break;
      case 'ArrowUp':
        this.place(this.x, this.y - 20);
        break;
      case 'ArrowDown':
        this.place(this.x, this.y + 20);
        break;
      case 'Home':
      case 'Enter':
      case ' ':
        this.reset();
        break;
      default:
        return;
    }
    event.preventDefault();
  }

  protected reset() {
    this.place(0, 0);
  }

  private place(x: number, y: number) {
    const box = this.timer;
    const area = box.parentElement!;
    const limitX = Math.max(0, (area.clientWidth - box.offsetWidth) / 2);
    const limitY = Math.max(0, (area.clientHeight - box.offsetHeight) / 2 - 8);
    this.x = clamp(x, -limitX, limitX);
    this.y = clamp(y, -limitY, limitY);
    box.style.translate = this.x + 'px ' + this.y + 'px';
  }
}
