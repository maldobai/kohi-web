import type { Catalog, Clock, HistoryItem, Routine, Step } from './models';
import { MAX_STEP_SECONDS, initial } from './timer.ts';
import { youtubeUrl } from './youtube.ts';

export const themes = ['Pearl', 'Sky', 'Blush', 'Graphite'] as const;
export const modes = ['auto', 'day', 'evening', 'night'] as const;
export type Mode = (typeof modes)[number];

export interface Settings {
  scene: string;
  lighting: Mode;
  theme: (typeof themes)[number];
  goal: number;
  rain: boolean;
  rainVolume: number;
  snow: boolean;
  fire: boolean;
  fireVolume: number;
  brightness: number;
  autoAdvance: boolean;
  music: string;
  volume: number;
  chime: boolean;
  youtube: string;
}

export interface Library {
  clock: Clock;
  custom: Routine[];
  history: HistoryItem[];
  settings: Settings;
}

export function defaults(catalog: Catalog): Library {
  return {
    clock: initial(catalog.routines[0]),
    custom: [],
    history: [],
    settings: {
      scene: new Date().getMonth() === 11 ? 'winter' : 'loft',
      ...AMBIENCE_DEFAULTS,
      lighting: 'auto',
      theme: 'Pearl',
      goal: 120,
      rain: false,
      rainVolume: 0.3,
      music: '',
      volume: 0.55,
      chime: true,
      youtube: '',
    },
  };
}

export const MAX_STEPS = 64;
export const MAX_GOAL_MINUTES = 1440;

function validName(value: string): boolean {
  return typeof value === 'string' && value.trim().length > 0 && value.length <= 72;
}

function validStep(step: Step): boolean {
  return (
    !!step &&
    ['focus', 'break'].includes(step.kind) &&
    validName(step.name) &&
    Number.isInteger(step.seconds) &&
    step.seconds >= 1 &&
    step.seconds <= MAX_STEP_SECONDS
  );
}

export function validRoutine(routine: Routine): boolean {
  if (!routine || typeof routine.id !== 'string' || !routine.id || !validName(routine.name))
    return false;
  const { steps, repeat, autoFocus, autoBreak } = routine;
  if (!Array.isArray(steps) || steps.length < 1 || steps.length > MAX_STEPS) return false;

  return (
    steps.every(validStep) &&
    steps.some((step) => step.kind === 'focus') &&
    [repeat, autoFocus, autoBreak].every((flag) => typeof flag === 'boolean')
  );
}

export function validClock(clock: Clock): boolean {
  if (!clock || !validRoutine(clock.routine) || !Number.isInteger(clock.index)) return false;
  const step = clock.routine.steps[clock.index];
  if (
    !step ||
    !Number.isFinite(clock.leftMs) ||
    clock.leftMs < 0 ||
    clock.leftMs > step.seconds * 1000
  )
    return false;
  if (!['ready', 'running', 'paused', 'finished'].includes(clock.status)) return false;
  if (typeof clock.task !== 'string' || clock.task.length > 180 || !Array.isArray(clock.outcomes))
    return false;
  return clock.status === 'running'
    ? Number.isSafeInteger(clock.deadline)
    : clock.deadline === null;
}

function validEntry(entry: HistoryItem): boolean {
  return (
    !!entry &&
    typeof entry.task === 'string' &&
    typeof entry.name === 'string' &&
    typeof entry.routine === 'string' &&
    Number.isFinite(entry.ended) &&
    Number.isFinite(entry.active) &&
    entry.active >= 0 &&
    entry.active <= MAX_STEP_SECONDS &&
    ['focus', 'break'].includes(entry.kind) &&
    ['completed', 'skipped', 'stopped'].includes(entry.outcome)
  );
}

const AMBIENCE_DEFAULTS = {
  snow: false,
  fire: false,
  fireVolume: 0.38,
  brightness: 0.8,
  autoAdvance: false,
};

function validSettings(settings: Settings, catalog: Catalog): boolean {
  if (!settings || !catalog.scenes.some((scene) => scene.id === settings.scene)) return false;
  if (!modes.includes(settings.lighting) || !themes.includes(settings.theme)) return false;
  if (!Number.isInteger(settings.goal) || settings.goal < 1 || settings.goal > MAX_GOAL_MINUTES)
    return false;
  if (typeof settings.rain !== 'boolean' || typeof settings.chime !== 'boolean') return false;
  if (
    typeof settings.snow !== 'boolean' ||
    typeof settings.fire !== 'boolean' ||
    typeof settings.autoAdvance !== 'boolean'
  )
    return false;
  if (settings.snow && settings.rain) return false;
  const levels = [settings.volume, settings.rainVolume, settings.fireVolume];
  if (
    !Number.isFinite(settings.brightness) ||
    settings.brightness < 0.35 ||
    settings.brightness > 1.15
  )
    return false;
  if (!levels.every((level) => Number.isFinite(level) && level >= 0 && level <= 1)) return false;

  const sources = ['', 'youtube', ...catalog.tracks.map((track) => track.id)];
  return (
    sources.includes(settings.music) &&
    typeof settings.youtube === 'string' &&
    (settings.music !== 'youtube' || !!youtubeUrl(settings.youtube))
  );
}

export function decode(raw: string, catalog: Catalog): Library {
  const data: Library = JSON.parse(raw);
  if (!data || !validClock(data.clock)) throw new Error('Invalid timer');
  if (!Array.isArray(data.custom) || !data.custom.every(validRoutine))
    throw new Error('Invalid routines');
  if (!Array.isArray(data.history) || !data.history.every(validEntry))
    throw new Error('Invalid history');
  // Additive upgrade for saved v1 timers. Keep the user's scene and rain preference.
  data.settings = { ...AMBIENCE_DEFAULTS, ...data.settings };
  if (!validSettings(data.settings, catalog)) throw new Error('Invalid settings');
  return data;
}
