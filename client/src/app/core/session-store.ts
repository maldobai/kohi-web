import { Injectable, computed, inject, signal, type OnDestroy } from '@angular/core';

import { hourLight } from '../domain/environment';
import { HISTORY_LIMIT, summarizeDay } from '../domain/history';
import type { Library, Settings } from '../domain/library';
import type { Command, Routine } from '../domain/models';
import { adjustedDuration, remaining, transition } from '../domain/timer';
import { BrowserLibrary } from './browser-library';
import { CATALOG } from './catalog';
import { Playback } from './playback';

/** The single writer for the current browser session. UI components send commands. */
@Injectable({ providedIn: 'root' })
export class SessionStore implements OnDestroy {
  readonly catalog = inject(CATALOG);
  private readonly storage = inject(BrowserLibrary);
  private readonly playback = inject(Playback);
  private readonly library = signal(this.storage.load());
  private readonly mutedTab = signal(false);
  private readonly timestamp = signal(Date.now());
  private readonly ticker: number;

  readonly storageIssue = this.storage.unavailable.asReadonly();
  readonly now = this.timestamp.asReadonly();
  readonly clock = computed(() => this.library().clock);
  readonly config = computed(() => this.library().settings);
  readonly history = computed(() => this.library().history);
  readonly routines = computed(() => [...this.catalog.routines, ...this.library().custom]);
  readonly routine = computed(() => this.clock().routine);
  readonly steps = computed(() => this.routine().steps);
  readonly step = computed(() => this.steps()[this.clock().index]);
  readonly running = computed(() => this.clock().status === 'running');
  readonly finished = computed(() => this.clock().status === 'finished');
  readonly left = computed(() => Math.ceil(remaining(this.clock(), this.now()) / 1000));

  readonly midnight = computed(() => new Date(this.now()).setHours(0, 0, 0, 0));
  readonly today = computed(() =>
    summarizeDay(this.history(), this.midnight(), this.config().goal),
  );
  readonly light = computed(() => {
    const lighting = this.config().lighting;
    if (lighting !== 'auto') return lighting;
    return hourLight(this.catalog.periods, new Date(this.now()).getHours());
  });
  readonly scene = computed(() =>
    this.catalog.scenes.find((scene) => scene.id === this.config().scene)!,
  );
  readonly music = computed(() =>
    this.catalog.tracks.find((track) => track.id === this.config().music),
  );
  readonly needsAudio = computed(
    () =>
      this.playback.blocked() ||
      (this.mutedTab() && (this.config().rain || this.config().fire || !!this.music())),
  );

  constructor() {
    this.playback.onTrackEnded = () => {
      if (this.config().autoAdvance && this.music() && !this.mutedTab()) this.changeTrack(1);
    };
    this.storage.onExternalChange((library) => {
      this.library.set(library);
      // A second tab should not start a second copy of the same track.
      this.mutedTab.set(true);
      this.playback.pause();
      this.tick();
    });
    this.tick();
    this.syncAudio();
    this.ticker = window.setInterval(() => this.tick(), 250);
  }

  ngOnDestroy() {
    window.clearInterval(this.ticker);
  }

  tick() {
    const now = Date.now();
    const { deadline } = this.clock();
    if (deadline !== null && deadline <= now) {
      this.send('tick');
    } else if (this.running() || Math.floor(now / 1000) !== Math.floor(this.now() / 1000)) {
      this.timestamp.set(now);
    }
  }

  send(command: Command) {
    const time = Date.now();
    this.timestamp.set(time);
    if (command !== 'tick') {
      this.playback.unlock();
      this.mutedTab.set(false);
    }

    const { clock, entry } = transition(this.clock(), command, time);
    const history = entry ? [entry, ...this.history()].slice(0, HISTORY_LIMIT) : this.history();
    this.save({ clock, history });
    if (!this.mutedTab() && entry?.outcome === 'completed' && this.config().chime) {
      this.playback.chime();
    }
    this.syncAudio();
  }

  canAdjust(minutes: number): boolean {
    return adjustedDuration(this.clock(), minutes, this.now()) !== null;
  }

  adjust(minutes: number) {
    this.send({ adjustMinutes: minutes });
  }

  updateSettings(patch: Partial<Settings>) {
    const settings = { ...this.config(), ...patch };
    if (patch.snow) settings.rain = false;
    if (patch.rain) settings.snow = false;
    this.save({ settings });
    const audioKeys = [
      'rain',
      'snow',
      'music',
      'volume',
      'rainVolume',
      'fire',
      'fireVolume',
      'autoAdvance',
    ];
    if (audioKeys.some((key) => key in patch)) {
      this.mutedTab.set(false);
      this.syncAudio();
    }
  }

  changeTrack(direction: 1 | -1) {
    const tracks = this.catalog.tracks;
    const index = tracks.findIndex((track) => track.id === this.config().music);
    const next = index < 0 ? 0 : (index + direction + tracks.length) % tracks.length;
    this.updateSettings({ music: tracks[next].id });
  }

  setTask(task: string) {
    this.save({ clock: { ...this.clock(), task: task.trim().slice(0, 180) } });
  }

  isCustom(id: string) {
    return this.library().custom.some((routine) => routine.id === id);
  }

  saveRoutine(routine: Routine) {
    const others = this.library().custom.filter((item) => item.id !== routine.id);
    this.save({ custom: [...others, routine] });
  }

  removeRoutine(id: string) {
    this.save({ custom: this.library().custom.filter((routine) => routine.id !== id) });
  }

  enableAudio() {
    this.playback.unlock();
    this.mutedTab.set(false);
    this.syncAudio();
  }

  private syncAudio() {
    if (!this.mutedTab()) this.playback.sync(this.clock(), this.config(), this.catalog);
  }

  private save(changes: Partial<Library>) {
    const updated = { ...this.library(), ...changes };
    this.library.set(updated);
    this.storage.save(updated);
  }
}
