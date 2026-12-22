export interface Step { kind: 'focus' | 'break'; name: string; seconds: number }
export interface Routine {
  id: string; name: string; steps: Step[];
  autoFocus: boolean; autoBreak: boolean; repeat: boolean;
}
export interface Catalog {
  version: number;
  routines: Routine[];
  scenes: { id: string; name: string }[];
  periods: { startHour: number; light: string }[];
  tracks: { id: string; name: string; genre: string; file: string }[];
}

export type Outcome = 'completed' | 'skipped' | 'stopped';
export interface HistoryItem {
  name: string; kind: Step['kind']; routine: string; task: string;
  ended: number; active: number; outcome: Outcome;
}
export interface Clock {
  routine: Routine; index: number; task: string;
  status: 'ready' | 'running' | 'paused' | 'finished';
  leftMs: number; deadline: number | null; outcomes: (Outcome | null)[];
}
export type Command = 'toggle' | 'tick' | 'skip' | 'restart' | 'reset'
  | { jump: number } | { seconds: number } | { routine: Routine };

export function validRoutine(r: Routine): boolean {
  return !!r && typeof r.id === 'string' && !!r.id && typeof r.name === 'string'
    && !!r.name.trim() && r.name.length <= 72 && Array.isArray(r.steps)
    && r.steps.length > 0 && r.steps.length <= 64 && r.steps.every(s => !!s
      && ['focus', 'break'].includes(s.kind) && typeof s.name === 'string' && !!s.name.trim()
      && s.name.length <= 72 && Number.isInteger(s.seconds) && s.seconds >= 1 && s.seconds <= 86400)
    && r.steps.some(s => s.kind === 'focus')
    && [r.repeat, r.autoFocus, r.autoBreak].every(b => typeof b === 'boolean');
}

export function validClock(c: Clock): boolean {
  return !!c && validRoutine(c.routine) && Number.isInteger(c.index) && !!c.routine.steps[c.index]
    && ['ready','running','paused','finished'].includes(c.status) && typeof c.task === 'string'
    && c.task.length <= 180 && Number.isFinite(c.leftMs) && c.leftMs >= 0
    && c.leftMs <= c.routine.steps[c.index].seconds * 1000 && Array.isArray(c.outcomes)
    && (c.status === 'running' ? Number.isSafeInteger(c.deadline) : c.deadline === null);
}

export function initial(routine: Routine): Clock {
  return { routine, index: 0, status: 'ready', task: '', deadline: null,
    leftMs: routine.steps[0].seconds * 1000, outcomes: [] };
}
export function remaining(c: Clock, now: number) {
  return c.deadline === null ? c.leftMs : Math.max(0, Math.min(c.leftMs, c.deadline - now));
}
export function duration(steps: Step[]) {
  return steps.reduce((sum, s) => sum + s.seconds, 0);
}
export function project(c: Clock, now: number) {
  const starts: number[] = [];
  let end = now + remaining(c, now);
  for (let i = c.index + 1; i < c.routine.steps.length; i++) {
    starts[i] = end;
    end += c.routine.steps[i].seconds * 1000;
  }
  return { starts, end };
}

// Store deadlines, never decrement a counter. One transition can log at most one
// step, even when a click and a background wake both arrive after the deadline.
export function transition(c: Clock, command: Command, now: number): { clock: Clock; entry?: HistoryItem } {
  const step = c.routine.steps[c.index];
  const leftMs = remaining(c, now);
  const due = c.status === 'running' && leftMs === 0;
  const active = c.status === 'running' || c.status === 'paused';
  const log = (outcome: Outcome): HistoryItem => ({
    name: step.name, routine: c.routine.name, kind: step.kind, outcome, task: c.task,
    ended: due ? c.deadline! : now, active: Math.floor(step.seconds - leftMs / 1000)
  });
  const start = (clock: Clock, at = now): Clock => ({ ...clock, status: 'running', deadline: at + clock.leftMs });
  const prepare = (index: number): Clock => ({
    ...c, index, status: 'ready', deadline: null, leftMs: c.routine.steps[index].seconds * 1000,
    outcomes: c.outcomes.slice(0, index)
  });
  if (due || (command === 'skip' && c.status !== 'finished')) {
    const entry = log(due ? 'completed' : 'skipped');
    const outcomes = c.outcomes.slice();
    outcomes[c.index] = entry.outcome;
    const last = c.index + 1 === c.routine.steps.length;
    if (last && !c.routine.repeat) {
      return { clock: { ...c, status: 'finished', outcomes, leftMs: 0, deadline: null }, entry };
    }
    const clock = prepare(last ? 0 : c.index + 1);
    clock.outcomes = last ? [] : outcomes;
    const auto = c.routine.steps[clock.index].kind === 'focus' ? c.routine.autoFocus : c.routine.autoBreak;
    return { clock: auto && now - entry.ended < 3000 ? start(clock, entry.ended) : clock, entry };
  }
  if (command === 'toggle') {
    if (c.status === 'running') return {clock: {...c, status:'paused', leftMs, deadline:null}};
    return { clock: start(c.status === 'finished' ? prepare(0) : c) };
  }
  if (command === 'tick' || command === 'skip') return { clock: c };
  if (typeof command === 'object' && 'seconds' in command) {
    const seconds = command.seconds;
    const nextLeft = leftMs + (seconds - step.seconds) * 1000;
    if (!Number.isInteger(seconds) || seconds > 86400 || nextLeft <= 0 || c.status === 'finished') return {clock:c};
    const steps = c.routine.steps.map((s, i) => i === c.index ? {...s, seconds} : s);
    return { clock: {...c, routine: {...c.routine, steps}, leftMs: nextLeft, deadline: c.deadline === null ? null : now + nextLeft} };
  }
  const entry = active ? log('stopped') : undefined;
  if (typeof command === 'object' && 'routine' in command) return {clock: initial(command.routine), entry};
  const target = command === 'reset' ? 0 : command === 'restart' ? c.index : command.jump;
  if (!Number.isInteger(target) || !c.routine.steps[target]) return {clock: c};
  return { clock: prepare(target), entry };
}

export function clockText(seconds: number): string {
  const fields = [Math.floor(seconds / 60) % 60, seconds % 60];
  if (seconds >= 3600) fields.unshift(Math.floor(seconds / 3600));
  return fields.map(n => n.toString().padStart(2, '0')).join(':');
}
export function short(seconds: number): string {
  return [Math.floor(seconds / 3600) + 'h', Math.floor(seconds / 60) % 60 + 'm', seconds % 60 + 's']
    .filter(x => !x.startsWith('0')).join(' ') || '0m';
}
export function parseDuration(text: string): number | null {
  if (!/^\d{1,4}(:[0-5]\d){0,2}$/.test(text.trim())) return null;
  const fields = text.trim().split(':').map(Number);
  const value = fields.length === 1 ? fields[0] * 60 : fields.reduce((t, x) => t * 60 + x, 0);
  return value > 0 && value <= 86400 ? value : null;
}
export function hourLight(periods: Catalog['periods'], hour: number): string {
  return periods.findLast(p => p.startHour <= hour)?.light ?? 'night';
}
