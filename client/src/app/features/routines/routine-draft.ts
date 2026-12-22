import { validRoutine } from '../../domain/library.ts';
import type { Routine, Step } from '../../domain/models';
import { formatCountdown, parseDuration } from '../../domain/time.ts';

type DraftStep = Pick<Step, 'name' | 'kind'> & { duration: string };
export type RoutineDraft = Omit<Routine, 'steps'> & { steps: DraftStep[] };

export function newStep(kind: Step['kind']): DraftStep {
  return kind === 'focus'
    ? { kind, name: 'Focus', duration: '25:00' }
    : { kind, name: 'Break', duration: '05:00' };
}

// Keep each duration string with its step while editing and reordering.
// Parse all fields together when saving so incomplete inputs never reach storage.
export function createDraft(source?: Routine, copy = false): RoutineDraft {
  if (!source) {
    return {
      id: '',
      name: '',
      autoFocus: false,
      autoBreak: true,
      repeat: false,
      steps: [newStep('focus'), newStep('break')],
    };
  }

  return {
    ...source,
    id: copy ? '' : source.id,
    name: copy ? source.name + ' copy' : source.name,
    steps: source.steps.map(({ kind, name, seconds }) => ({
      kind,
      name,
      duration: formatCountdown(seconds),
    })),
  };
}

export function buildRoutine(draft: RoutineDraft): Routine | null {
  const routine: Routine = {
    ...draft,
    id: draft.id || crypto.randomUUID(),
    name: draft.name.trim(),
    steps: draft.steps.map(({ kind, name, duration }) => ({
      kind,
      name: name.trim(),
      seconds: parseDuration(duration) ?? 0,
    })),
  };
  return validRoutine(routine) ? routine : null;
}
