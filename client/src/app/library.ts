import { initial, validClock, validRoutine } from './timer';
import type { Catalog, Clock, HistoryItem, Routine } from './timer';

export const storageKey = 'kohi.web.v1';
export const themes = ['Pearl', 'Sky', 'Blush', 'Graphite'] as const;
export const modes = ['auto', 'day', 'evening', 'night'] as const;
export type Mode = typeof modes[number];

export interface Settings {
  scene: string; lighting: Mode; theme: typeof themes[number]; goal: number;
  rain: boolean; rainVolume: number; music: string; volume: number; chime: boolean;
  youtube: string;
}
export interface Library {
  clock: Clock; custom: Routine[]; history: HistoryItem[]; settings: Settings;
}
export function defaults(catalog: Catalog): Library {
  return {
    clock: initial(catalog.routines[0]), custom: [], history: [],
    settings: {scene:'loft', lighting:'auto', theme:'Pearl', goal:120, rain:false,
      rainVolume:0.3, music:'', volume:0.55, chime:true, youtube:''}
  };
}
export function decode(raw: string, catalog: Catalog): Library {
  const data: Library = JSON.parse(raw);
  const s = data.settings;
  if (!validClock(data.clock) || !Array.isArray(data.custom) || !data.custom.every(validRoutine)
    || !Array.isArray(data.history) || !data.history.every(h => h && typeof h.task === 'string'
      && typeof h.name === 'string' && typeof h.routine === 'string' && Number.isFinite(h.ended)
      && Number.isFinite(h.active) && h.active >= 0 && h.active <= 86400
      && ['focus','break'].includes(h.kind) && ['completed','skipped','stopped'].includes(h.outcome))
    || !s || !catalog.scenes.some(scene => scene.id === s.scene)
    || !modes.includes(s.lighting) || !themes.includes(s.theme) || !Number.isInteger(s.goal)
    || s.goal < 1 || s.goal > 1440 || typeof s.rain !== 'boolean' || typeof s.chime !== 'boolean'
    || ![s.volume, s.rainVolume].every(x => typeof x === 'number' && x >= 0 && x <= 1)
    || !['','youtube', ...catalog.tracks.map(t => t.id)].includes(s.music)
    || typeof s.youtube !== 'string' || (s.music === 'youtube' && !youtubeUrl(s.youtube))) {
    throw new Error('Invalid Kōhī data');
  }
  return data;
}

// Allow only YouTube identifiers. Do not forward arbitrary URLs or tracking parameters.
export function youtubeUrl(raw: string): string | null {
  try {
    const input = raw.trim();
    const u = new URL(input.includes('://') ? input : 'https://' + input);
    const compact = ['youtu.be','www.youtu.be'].includes(u.hostname);
    if (!['https:', 'http:'].includes(u.protocol) || u.username || u.password || u.port ||
      (!compact && !['youtube.com','www.youtube.com','music.youtube.com','m.youtube.com'].includes(u.hostname))) return null;
    const path = u.pathname.split('/').filter(Boolean);
    const id = compact ? path[0] : path[0] === 'watch' ? u.searchParams.get('v') :
      ['embed', 'live', 'shorts'].includes(path[0]) ? path[1] : null;
    const list = u.searchParams.get('list');
    if (!id && !list || id && !/^[\w-]{11}$/.test(id) || list && !/^[\w-]{2,128}$/.test(list)) return null;
    const out = new URL(id ? 'https://www.youtube.com/watch' : 'https://www.youtube.com/playlist');
    if (id) out.searchParams.set('v',id);
    if (list) out.searchParams.set('list',list);
    const offset = u.searchParams.get('t') || u.searchParams.get('start');
    if (offset && /^[0-9hms]{1,12}$/.test(offset)) out.searchParams.set('t',offset);
    if (list && /^[1-9]\d{0,4}$/.test(u.searchParams.get('index') ?? ''))
      out.searchParams.set('index',u.searchParams.get('index')!);
    return out.href;
  } catch { return null; }
}
