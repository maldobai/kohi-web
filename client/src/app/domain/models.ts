export interface Step {
  kind: 'focus' | 'break';
  name: string;
  seconds: number;
}

export interface Routine {
  id: string;
  name: string;
  steps: Step[];
  autoFocus: boolean;
  autoBreak: boolean;
  repeat: boolean;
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
  name: string;
  kind: Step['kind'];
  routine: string;
  task: string;
  ended: number;
  active: number;
  outcome: Outcome;
}

/** Milliseconds are used for the clock. Step lengths and history entries use whole seconds. */
export interface Clock {
  routine: Routine;
  index: number;
  task: string;
  status: 'ready' | 'running' | 'paused' | 'finished';
  leftMs: number;
  deadline: number | null;
  outcomes: (Outcome | null)[];
}

export type Command =
  | 'toggle'
  | 'tick'
  | 'skip'
  | 'restart'
  | 'reset'
  | { jump: number }
  | { seconds: number }
  | { routine: Routine };
