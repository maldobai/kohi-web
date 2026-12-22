import { Directive, ElementRef, inject } from '@angular/core';

import { ViewControls } from './view-controls';

@Directive({
  selector: '[kohiDragLook]',
  host: {
    '(pointerdown)': 'start($event)',
    '(pointermove)': 'move($event)',
    '(pointerup)': 'stop($event)',
    '(pointercancel)': 'stop($event)',
    '(lostpointercapture)': 'stop($event)',
    '(wheel)': 'wheel($event)',
    '(window:keydown)': 'key($event)',
    '[class.dragging]': 'dragging',
  },
})
export class DragLook {
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly controls = inject(ViewControls);
  private pointer?: { id: number; x: number; y: number };
  protected dragging = false;

  protected start(event: PointerEvent) {
    if (!event.isPrimary || event.button !== 0 || !(event.target instanceof Element)) return;
    if (event.target.closest('button, a, input, dialog, [kohiMoveTimer], .glass')) return;
    this.host.setPointerCapture(event.pointerId);
    this.pointer = { id: event.pointerId, x: event.clientX, y: event.clientY };
  }

  protected move(event: PointerEvent) {
    if (!this.pointer || this.pointer.id !== event.pointerId) return;
    const dx = event.clientX - this.pointer.x;
    const dy = event.clientY - this.pointer.y;
    if (!this.dragging && Math.hypot(dx, dy) < 6) return;
    this.dragging = true;
    this.controls.exploring.set(true);
    const scale = 1 / this.controls.view().zoom;
    this.controls.pan(
      (-dx * 135 * scale) / this.host.clientWidth,
      (dy * 70 * scale) / this.host.clientHeight,
    );
    this.pointer.x = event.clientX;
    this.pointer.y = event.clientY;
  }

  protected stop(event: PointerEvent) {
    if (event.pointerId !== this.pointer?.id) return;
    this.pointer = undefined;
    this.dragging = false;
  }

  protected wheel(event: WheelEvent) {
    if (
      !this.controls.exploring() ||
      event.ctrlKey ||
      event.metaKey ||
      this.host.querySelector('dialog[open]')
    )
      return;
    event.preventDefault();
    this.controls.zoom(-Math.sign(event.deltaY) * 0.1);
  }

  protected key(event: KeyboardEvent) {
    if (
      !this.controls.exploring() ||
      event.defaultPrevented ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;
    if (
      this.host.querySelector('dialog[open]') ||
      (event.target instanceof Element && event.target.closest('input, [kohiMoveTimer]'))
    )
      return;
    switch (event.key) {
      case 'ArrowLeft':
        this.controls.pan(-8, 0);
        break;
      case 'ArrowRight':
        this.controls.pan(8, 0);
        break;
      case 'ArrowUp':
        this.controls.pan(0, 5);
        break;
      case 'ArrowDown':
        this.controls.pan(0, -5);
        break;
      case '-':
        this.controls.zoom(-0.2);
        break;
      case '+':
      case '=':
        this.controls.zoom(0.2);
        break;
      case 'Home':
        this.controls.reset();
        break;
      case 'Escape':
        this.controls.toggle();
        break;
      default:
        return;
    }
    event.preventDefault();
  }
}
