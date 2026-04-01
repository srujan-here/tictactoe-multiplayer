export const OpCode = {
  MOVE: 1,
  STATE: 2,
  DONE: 3,
  REJECTED: 4,
  COUNTDOWN: 5,
} as const;

export const Mark = {
  EMPTY: 0,
  X: 1,
  O: 2,
} as const;

export type Mark = (typeof Mark)[keyof typeof Mark];
export type OpCode = (typeof OpCode)[keyof typeof OpCode];
