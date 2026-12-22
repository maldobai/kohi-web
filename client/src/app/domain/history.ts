import type { HistoryItem } from './models';

export const HISTORY_LIMIT = 5000;

export function summarizeDay(history: HistoryItem[], midnight: number, goalMinutes: number) {
  // Calendar arithmetic keeps the boundaries correct on 23- and 25-hour days.
  const tomorrow = new Date(midnight);
  tomorrow.setDate(tomorrow.getDate() + 1);
  let completed = 0;
  let seconds = 0;
  for (const entry of history) {
    if (entry.kind !== 'focus' || entry.ended < midnight || entry.ended >= tomorrow.getTime())
      continue;
    seconds += entry.active;
    if (entry.outcome === 'completed') completed++;
  }

  const goal = Math.min(100, (seconds / (goalMinutes * 60)) * 100);
  return { seconds, completed, goal };
}

export function summarizeWeek(history: HistoryItem[], today: number, goalMinutes: number) {
  return Array.from({ length: 7 }, (_, index) => {
    const day = new Date(today);
    day.setDate(day.getDate() + index - 6);
    const name = day.toLocaleDateString(undefined, { weekday: 'short' });
    const { seconds, goal } = summarizeDay(history, day.getTime(), goalMinutes);
    return { name, seconds, percent: goal };
  });
}
