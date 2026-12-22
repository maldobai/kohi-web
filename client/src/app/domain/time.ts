import type { Step } from './models';

export function totalSeconds(steps: readonly Step[]): number {
  return steps.reduce((total, step) => total + step.seconds, 0);
}

export function formatCountdown(seconds: number): string {
  const fields = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (seconds >= 3600) fields.unshift(Math.floor(seconds / 3600));
  return fields.map((n) => n.toString().padStart(2, '0')).join(':');
}

export function formatDuration(seconds: number): string {
  return (
    [Math.floor(seconds / 3600) + 'h', (Math.floor(seconds / 60) % 60) + 'm', (seconds % 60) + 's']
      .filter((x) => !x.startsWith('0'))
      .join(' ') || '0m'
  );
}

export function parseDuration(text: string): number | null {
  if (!/^\d{1,4}(:[0-5]\d){0,2}$/.test(text.trim())) return null;
  const fields = text.trim().split(':').map(Number);
  const value = fields.length === 1 ? fields[0] * 60 : fields.reduce((t, x) => t * 60 + x, 0);
  return value > 0 && value <= 86400 ? value : null;
}

const localTime = new Intl.DateTimeFormat(undefined, { hour: 'numeric', minute: '2-digit' });
const localDay = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });

export function formatLocalTime(timestamp: number, now: number): string {
  const sameDay = new Date(timestamp).toDateString() === new Date(now).toDateString();
  const time = localTime.format(timestamp);
  return sameDay ? time : localDay.format(timestamp) + ' ' + time;
}
