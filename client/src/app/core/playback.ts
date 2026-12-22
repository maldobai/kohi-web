import { Injectable, signal, type OnDestroy } from '@angular/core';

import type { Settings } from '../domain/library';
import type { Catalog, Clock } from '../domain/models';

@Injectable({ providedIn: 'root' })
export class Playback implements OnDestroy {
  private readonly score = new Audio();
  private readonly rain = new Audio();
  private readonly fireplace = new Audio();
  private context?: AudioContext;
  private current = '';
  readonly blocked = signal(false);
  onTrackEnded?: () => void;

  constructor() {
    this.score.preload = 'none';
    this.score.onended = () => this.onTrackEnded?.();
    for (const layer of [this.rain, this.fireplace]) {
      layer.loop = true;
      layer.preload = 'none';
    }
  }

  unlock() {
    if (!window.AudioContext) return;
    this.context ??= new AudioContext();
    if (this.context.state === 'suspended') void this.context.resume().catch(() => {});
  }

  chime() {
    const ctx = this.context;
    if (!ctx || ctx.state !== 'running') return;
    const amp = ctx.createGain();
    amp.connect(ctx.destination);
    amp.gain.setValueAtTime(0.001, ctx.currentTime);
    amp.gain.exponentialRampToValueAtTime(0.1, ctx.currentTime + 0.025);
    amp.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 1.4);
    for (const hz of [659.25, 987.77]) {
      const tone = ctx.createOscillator();
      tone.frequency.value = hz;
      tone.connect(amp);
      tone.start();
      tone.stop(ctx.currentTime + 1.45);
    }
  }

  private play(audio: HTMLAudioElement) {
    if (!audio.paused) return;
    void audio.play().catch((e) => {
      if (e.name !== 'AbortError') this.blocked.set(true);
    });
  }

  sync(clock: Clock, settings: Settings, catalog: Catalog) {
    this.blocked.set(false);
    this.score.volume = settings.volume;
    this.score.loop = !settings.autoAdvance;
    const playing = clock.status === 'running' && clock.routine.steps[clock.index].kind === 'focus';
    const track = catalog.tracks.find((t) => t.id === settings.music);
    if (this.current !== settings.music) {
      this.score.pause();
      this.current = settings.music;
      if (track) this.score.src = 'media/' + track.file;
    }
    if (playing && track && settings.volume) this.play(this.score);
    else this.score.pause();

    this.setLayer(this.rain, 'Rain.m4a', settings.rain, settings.rainVolume);
    this.setLayer(this.fireplace, 'Fireplace.m4a', settings.fire, settings.fireVolume);
  }

  private setLayer(layer: HTMLAudioElement, file: string, enabled: boolean, volume: number) {
    layer.volume = volume;
    if (!enabled || !volume) {
      layer.pause();
      return;
    }
    if (!layer.src) layer.src = 'media/' + file;
    this.play(layer);
  }

  pause() {
    this.score.pause();
    this.rain.pause();
    this.fireplace.pause();
  }

  ngOnDestroy() {
    this.score.onended = null;
    this.pause();
    void this.context?.close();
  }
}
