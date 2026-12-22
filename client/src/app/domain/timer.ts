import type { Clock, Command, HistoryItem, Outcome, Routine } from './models';

export const MAX_STEP_SECONDS = 24 * 60 * 60;
const AUTO_START_GRACE_MS = 3000;

interface Transition {
  clock: Clock;
  entry?: HistoryItem;
}

export function initial(routine: Routine): Clock {
  return {
    routine,
    index: 0,
    status: 'ready',
    task: '',
    deadline: null,
    leftMs: routine.steps[0].seconds * 1000,
    outcomes: [],
  };
}

export function remaining(clock: Clock, now: number): number {
  if (clock.deadline === null) return clock.leftMs;
  return Math.max(0, Math.min(clock.leftMs, clock.deadline - now));
}

export function project(clock: Clock, now: number) {
  const starts: number[] = [];
  let end = now + remaining(clock, now);
  for (let index = clock.index + 1; index < clock.routine.steps.length; index++) {
    starts[index] = end;
    end += clock.routine.steps[index].seconds * 1000;
  }

  return { starts, end };
}

/** One command can finish at most one step. A deadline wins a race with a click. */
export function transition(clock: Clock, command: Command, now: number): Transition {
  if (clock.deadline !== null && clock.deadline <= now) {
    return advance(clock, 'completed', clock.deadline, now);
  }

  switch (command) {
    case 'tick':
      return { clock };
    case 'toggle':
      return { clock: toggle(clock, now) };
    case 'skip':
      if (clock.status === 'finished') return { clock };
      return advance(clock, 'skipped', now, now);
    case 'restart':
      return jumpTo(clock, clock.index, now);
    case 'reset':
      return jumpTo(clock, 0, now);
  }

  if ('adjustMinutes' in command) {
    const seconds = adjustedDuration(clock, command.adjustMinutes, now);
    return { clock: seconds === null ? clock : resize(clock, seconds, now) };
  }

  if ('seconds' in command) return { clock: resize(clock, command.seconds, now) };
  if ('jump' in command) return jumpTo(clock, command.jump, now);
  return { clock: initial(command.routine), entry: interrupted(clock, now) };
}

function readyAt(clock: Clock, index: number): Clock {
  return {
    ...clock,
    index,
    status: 'ready',
    deadline: null,
    leftMs: clock.routine.steps[index].seconds * 1000,
    outcomes: clock.outcomes.slice(0, index),
  };
}

function start(clock: Clock, at: number): Clock {
  return { ...clock, status: 'running', deadline: at + clock.leftMs };
}

function toggle(clock: Clock, now: number): Clock {
  if (clock.status === 'running') {
    return { ...clock, status: 'paused', leftMs: remaining(clock, now), deadline: null };
  }

  return start(clock.status === 'finished' ? readyAt(clock, 0) : clock, now);
}

function record(clock: Clock, outcome: Outcome, ended: number): HistoryItem {
  const step = clock.routine.steps[clock.index];
  const active = Math.floor(step.seconds - remaining(clock, ended) / 1000);
  return {
    name: step.name,
    routine: clock.routine.name,
    kind: step.kind,
    task: clock.task,
    outcome,
    ended,
    active,
  };
}

function interrupted(clock: Clock, now: number): HistoryItem | undefined {
  if (clock.status === 'running' || clock.status === 'paused') {
    return record(clock, 'stopped', now);
  }

  return undefined;
}

function jumpTo(clock: Clock, index: number, now: number): Transition {
  if (!Number.isInteger(index) || !clock.routine.steps[index]) return { clock };
  return { clock: readyAt(clock, index), entry: interrupted(clock, now) };
}

function advance(
  clock: Clock,
  outcome: 'completed' | 'skipped',
  ended: number,
  now: number,
): Transition {
  const entry = record(clock, outcome, ended);
  const outcomes = clock.outcomes.slice();
  outcomes[clock.index] = outcome;

  const { routine, index } = clock;
  const last = index + 1 === routine.steps.length;
  if (last && !routine.repeat) {
    return {
      clock: { ...clock, status: 'finished', outcomes, leftMs: 0, deadline: null },
      entry,
    };
  }

  const next = readyAt({ ...clock, outcomes }, last ? 0 : index + 1);
  const isFocus = routine.steps[next.index].kind === 'focus';
  const autoStart = isFocus ? routine.autoFocus : routine.autoBreak;

  // After a long sleep, wait for the user instead of crediting unattended blocks.
  const onTime = now - ended < AUTO_START_GRACE_MS;
  return { clock: autoStart && onTime ? start(next, ended) : next, entry };
}

/** Shift the remaining time without rounding the elapsed fraction of a second. */
export function adjustedDuration(clock: Clock, minutes: number, now: number): number | null {
  if (!Number.isSafeInteger(minutes) || minutes === 0) return null;
  const seconds = clock.routine.steps[clock.index].seconds + minutes * 60;
  return canResize(clock, seconds, now) ? seconds : null;
}

export function canResize(clock: Clock, seconds: number, now: number): boolean {
  const step = clock.routine.steps[clock.index];
  const elapsedMs = step.seconds * 1000 - remaining(clock, now);
  return (
    clock.status !== 'finished' &&
    Number.isInteger(seconds) &&
    seconds <= MAX_STEP_SECONDS &&
    seconds * 1000 > elapsedMs
  );
}

function resize(clock: Clock, seconds: number, now: number): Clock {
  if (!canResize(clock, seconds, now)) return clock;
  const { routine, index } = clock;
  const deltaMs = (seconds - routine.steps[index].seconds) * 1000;
  const leftMs = remaining(clock, now) + deltaMs;
  const steps = routine.steps.map((step, i) => (i === index ? { ...step, seconds } : step));
  return {
    ...clock,
    routine: { ...routine, steps },
    leftMs,
    deadline: clock.deadline === null ? null : now + leftMs,
  };
}
