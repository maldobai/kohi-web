export interface Viewpoint {
  yaw: number;
  pitch: number;
  zoom: number;
}

export const INITIAL_VIEW: Viewpoint = { yaw: 0, pitch: 0, zoom: 1 };

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

export function turn(view: Viewpoint, horizontal: number, vertical: number): Viewpoint {
  return {
    ...view,
    yaw: (((view.yaw + horizontal) % 360) + 360) % 360,
    pitch: clamp(view.pitch + vertical, -18, 18),
  };
}

export function magnify(view: Viewpoint, delta: number): Viewpoint {
  return { ...view, zoom: Math.round(clamp(view.zoom + delta, 1, 2) * 100) / 100 };
}

export function panoramaUrl(scene: string, light: string): string {
  return 'media/' + scene + '_pano_' + light + '.webp';
}
