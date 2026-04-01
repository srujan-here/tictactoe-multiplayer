const enum OpCode {
  MOVE = 1,
  STATE = 2,
  DONE = 3,
  REJECTED = 4,
  COUNTDOWN = 5,
}

const enum Mark {
  EMPTY = 0,
  X = 1,
  O = 2,
}

interface MatchLabel {
  open: number;
  timed: number;
}

interface MatchState {
  presences: { [userId: string]: nkruntime.Presence };
  emptyTicks: number;
  board: Mark[];
  marks: { [userId: string]: Mark };
  mark: Mark;
  deadlineRemainingTicks: number;
  winner: Mark;
  winnerPositions: number[];
  playing: boolean;
  moveCount: number;
  label: MatchLabel;
  timed: boolean;
  turnDurationTicks: number;
  tickRate: number;
  matchId: string;
  playerUsernames: { [userId: string]: string };
  nextGameReminderSent: boolean;
}

interface MoveMessage {
  position: number;
}

interface StateMessage {
  board: Mark[];
  mark: Mark;
  marks: { [userId: string]: Mark };
  deadlineRemainingTicks: number;
  playing: boolean;
  playerUsernames: { [userId: string]: string };
}

interface DoneMessage {
  board: Mark[];
  winner: Mark;
  winnerPositions: number[];
  reason: string;
}

interface CountdownMessage {
  secondsRemaining: number;
}
