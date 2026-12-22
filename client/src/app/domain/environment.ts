import type { Catalog } from './models';

export function hourLight(periods: Catalog['periods'], hour: number): string {
  return periods.findLast((period) => period.startHour <= hour)?.light ?? 'night';
}

export function sceneUrl(id: string, light: string) {
  return 'media/' + id + '_' + light + '.webp';
}
