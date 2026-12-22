import { clamp, type Viewpoint } from './viewpoint.ts';

export interface Viewport {
  width: number;
  height: number;
}

// Edges of the glass in the authored panoramic textures, measured in UV coordinates.
const windows: Record<string, readonly [number, number, number, number]> = {
  winter: [0.399, 0.3, 0.568, 0.524],
  loft: [0.388, 0.29, 0.588, 0.61],
  garden: [0.344, 0.253, 0.627, 0.461],
  jazz: [0.4, 0.285, 0.58, 0.555],
};

export const VERTICAL_SPAN = 2.28;
const radians = Math.PI / 180;

export function fieldOfView(view: Viewpoint, viewport: Viewport) {
  const aspect = viewport.width / viewport.height;
  const vertical = Math.min(0.97, 1.65 / aspect) / view.zoom;
  return { vertical, horizontal: vertical * aspect };
}

// Project the window back onto the viewport with the same lens as the shader.
// Sampling the top and bottom edges follows the curvature of the panorama.
export function weatherClip(
  room: string,
  view: Viewpoint,
  viewport: Viewport,
  fallbackRatio?: number,
): string {
  const window = windows[room];
  if (!window) return 'none';
  const [left, top, right, bottom] = window;
  const { width, height } = viewport;
  const yaw = view.yaw > 180 ? view.yaw - 360 : view.yaw;
  if (!width || !height || Math.abs(yaw) > 105) return 'inset(50%)';

  if (fallbackRatio) {
    const scale = 1.42 * view.zoom;
    const x = (scale * fallbackRatio * height) / width;
    const shift = (1 - scale) * (0.5 - view.pitch * 0.025);
    const start = 0.5 + x * (left - 0.5 - yaw / 360);
    const end = 0.5 + x * (right - 0.5 - yaw / 360);
    return (
      'inset(' +
      [shift + top * scale, 1 - end, 1 - shift - bottom * scale, start]
        .map((v) => v * 100 + '%')
        .join(' ') +
      ')'
    );
  }

  const fov = fieldOfView(view, viewport);
  const pitch = view.pitch * radians;
  function point(u: number, v: number) {
    const longitude = (u - 0.5) * 2 * Math.PI - yaw * radians;
    const elevation = (0.5 - v) * VERTICAL_SPAN;
    const x = Math.sin(longitude) * Math.cos(elevation);
    const y = Math.sin(elevation);
    const z = Math.cos(longitude) * Math.cos(elevation);
    const depth = Math.max(0.01, z * Math.cos(pitch) + y * Math.sin(pitch));
    const screenX = 50 + (50 * x) / (depth * fov.horizontal);
    const screenY =
      50 - (50 * (y * Math.cos(pitch) - z * Math.sin(pitch))) / (depth * fov.vertical);
    return clamp(screenX, -500, 600).toFixed(2) + '% ' + clamp(screenY, -500, 600).toFixed(2) + '%';
  }

  const columns = Array.from({ length: 13 }, (_, index) => left + ((right - left) * index) / 12);
  const rim = [
    ...columns.map((u) => point(u, top)),
    ...columns.reverse().map((u) => point(u, bottom)),
  ];
  return 'polygon(' + rim.join(',') + ')';
}
