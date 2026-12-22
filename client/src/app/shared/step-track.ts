import { Component, input } from '@angular/core';

import type { Clock, Step } from '../domain/models';
import { formatDuration } from '../domain/time';

@Component({
  selector: 'kohi-step-track',
  templateUrl: './step-track.html',
  styleUrl: './step-track.css',
})
export class StepTrack {
  readonly steps = input.required<Step[]>();
  readonly clock = input<Clock>();
  readonly progress = input(0);
  protected readonly formatDuration = formatDuration;
}
