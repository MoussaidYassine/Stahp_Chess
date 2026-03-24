import type { TimeControl } from 'chess-powers-shared';

export interface TimeControlPreset extends TimeControl {
  key: string;
}

export const TIME_CONTROL_PRESETS: readonly TimeControlPreset[] = [
  { key: '1+0', category: 'bullet', initialMinutes: 1, incrementSeconds: 0 },
  { key: '1+1', category: 'bullet', initialMinutes: 1, incrementSeconds: 1 },
  { key: '2+1', category: 'bullet', initialMinutes: 2, incrementSeconds: 1 },
  { key: '3+0', category: 'blitz', initialMinutes: 3, incrementSeconds: 0 },
  { key: '3+2', category: 'blitz', initialMinutes: 3, incrementSeconds: 2 },
  { key: '5+0', category: 'blitz', initialMinutes: 5, incrementSeconds: 0 },
  { key: '10+0', category: 'rapid', initialMinutes: 10, incrementSeconds: 0 },
  { key: '10+5', category: 'rapid', initialMinutes: 10, incrementSeconds: 5 },
  { key: '15+10', category: 'rapid', initialMinutes: 15, incrementSeconds: 10 },
  { key: '30+0', category: 'classical', initialMinutes: 30, incrementSeconds: 0 },
  { key: '30+20', category: 'classical', initialMinutes: 30, incrementSeconds: 20 },
] as const;

export const DEFAULT_TIME_CONTROL: TimeControl = {
  category: 'blitz',
  initialMinutes: 3,
  incrementSeconds: 0,
};

