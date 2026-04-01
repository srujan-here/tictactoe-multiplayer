const matchInit: nkruntime.MatchInitFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  params: { [key: string]: string }
): { state: MatchState; tickRate: number; label: string } {
  const timed = params['timed'] === '1';
  const label: MatchLabel = {
    open: 1,
    timed: timed ? 1 : 0,
  };

  const state: MatchState = {
    presences: {},
    emptyTicks: 0,
    board: [
      Mark.EMPTY, Mark.EMPTY, Mark.EMPTY,
      Mark.EMPTY, Mark.EMPTY, Mark.EMPTY,
      Mark.EMPTY, Mark.EMPTY, Mark.EMPTY,
    ],
    marks: {},
    mark: Mark.X,
    deadlineRemainingTicks: 0,
    winner: Mark.EMPTY,
    winnerPositions: [],
    playing: false,
    moveCount: 0,
    label: label,
    timed: timed,
    turnDurationTicks: timed ? 30 * 5 : 0,
    tickRate: 5,
    matchId: ctx.matchId || '',
    playerUsernames: {},
    nextGameReminderSent: false,
  };

  return { state, tickRate: 5, label: JSON.stringify(label) };
};

const matchJoinAttempt: nkruntime.MatchJoinAttemptFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  presence: nkruntime.Presence,
  metadata: { [key: string]: any }
): { state: MatchState; accept: boolean; rejectMessage?: string } | null {
  // Allow reconnect
  if (state.presences[presence.userId]) {
    return { state, accept: true };
  }

  // Allow if less than 2 players
  if (connectedPlayers(state.presences) < 2) {
    return { state, accept: true };
  }

  return { state, accept: false, rejectMessage: 'Match is full.' };
};

const matchJoin: nkruntime.MatchJoinFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  presences: nkruntime.Presence[]
): { state: MatchState } | null {
  for (const presence of presences) {
    state.presences[presence.userId] = presence;
    state.playerUsernames[presence.userId] = presence.username;

    // Assign mark if not already assigned (reconnect case)
    if (state.marks[presence.userId] === undefined) {
      const existingMarks = Object.keys(state.marks).length;
      if (existingMarks === 0) {
        state.marks[presence.userId] = Mark.X;
      } else {
        state.marks[presence.userId] = Mark.O;
      }
    }
  }

  // Start game when 2 players are present
  if (connectedPlayers(state.presences) === 2 && !state.playing) {
    state.playing = true;
    state.mark = Mark.X;
    if (state.timed) {
      state.deadlineRemainingTicks = state.turnDurationTicks;
    }

    state.label.open = 0;
    dispatcher.matchLabelUpdate(JSON.stringify(state.label));
  }

  // Broadcast current state to all
  const stateMessage: StateMessage = {
    board: state.board,
    mark: state.mark,
    marks: state.marks,
    deadlineRemainingTicks: state.deadlineRemainingTicks,
    playing: state.playing,
    playerUsernames: state.playerUsernames,
  };
  dispatcher.broadcastMessage(OpCode.STATE, JSON.stringify(stateMessage));

  return { state };
};

const matchLeave: nkruntime.MatchLeaveFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  presences: nkruntime.Presence[]
): { state: MatchState } | null {
  for (const presence of presences) {
    delete state.presences[presence.userId];
  }

  if (state.playing && state.winner === Mark.EMPTY) {
    // Find remaining player
    const remainingUserIds = Object.keys(state.presences);
    if (remainingUserIds.length === 1) {
      const remainingUserId = remainingUserIds[0];
      state.winner = state.marks[remainingUserId];
      state.winnerPositions = [];

      const doneMessage: DoneMessage = {
        board: state.board,
        winner: state.winner,
        winnerPositions: state.winnerPositions,
        reason: 'forfeit',
      };
      dispatcher.broadcastMessage(OpCode.DONE, JSON.stringify(doneMessage));

      recordMatchResult(nk, logger, state);
      state.playing = false;
    }
  }

  return { state };
};

const matchLoop: nkruntime.MatchLoopFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  messages: nkruntime.MatchMessage[]
): { state: MatchState } | null {
  // Auto-terminate if no presences for too long
  if (connectedPlayers(state.presences) === 0) {
    state.emptyTicks++;
    if (state.emptyTicks > 50) {
      return null;
    }
    return { state };
  }
  state.emptyTicks = 0;

  if (!state.playing) {
    return { state };
  }

  // Timer logic for timed matches
  if (state.timed) {
    state.deadlineRemainingTicks--;

    // Broadcast countdown every second (every tickRate ticks)
    if (state.deadlineRemainingTicks % state.tickRate === 0) {
      const secondsRemaining = Math.floor(state.deadlineRemainingTicks / state.tickRate);
      const countdownMessage: CountdownMessage = {
        secondsRemaining: secondsRemaining,
      };
      dispatcher.broadcastMessage(OpCode.COUNTDOWN, JSON.stringify(countdownMessage));
    }

    // Time ran out — current player forfeits
    if (state.deadlineRemainingTicks <= 0) {
      const opponentMark = state.mark === Mark.X ? Mark.O : Mark.X;
      state.winner = opponentMark;
      state.winnerPositions = [];

      const doneMessage: DoneMessage = {
        board: state.board,
        winner: state.winner,
        winnerPositions: state.winnerPositions,
        reason: 'timeout',
      };
      dispatcher.broadcastMessage(OpCode.DONE, JSON.stringify(doneMessage));

      recordMatchResult(nk, logger, state);
      state.playing = false;
      return { state };
    }
  }

  // Process messages
  for (const message of messages) {
    if (message.opCode !== OpCode.MOVE) {
      continue;
    }

    // Verify it's this player's turn
    if (state.marks[message.sender.userId] !== state.mark) {
      dispatcher.broadcastMessage(
        OpCode.REJECTED,
        JSON.stringify({ reason: 'Not your turn.' }),
        [message.sender]
      );
      continue;
    }

    let moveMessage: MoveMessage;
    try {
      moveMessage = JSON.parse(nk.binaryToString(message.data));
    } catch (e) {
      dispatcher.broadcastMessage(
        OpCode.REJECTED,
        JSON.stringify({ reason: 'Invalid message format.' }),
        [message.sender]
      );
      continue;
    }

    const position = moveMessage.position;

    // Validate position
    if (position < 0 || position > 8) {
      dispatcher.broadcastMessage(
        OpCode.REJECTED,
        JSON.stringify({ reason: 'Invalid position.' }),
        [message.sender]
      );
      continue;
    }

    // Validate cell is empty
    if (state.board[position] !== Mark.EMPTY) {
      dispatcher.broadcastMessage(
        OpCode.REJECTED,
        JSON.stringify({ reason: 'Cell is already occupied.' }),
        [message.sender]
      );
      continue;
    }

    // Apply move
    state.board[position] = state.mark;
    state.moveCount++;

    // Check for winner
    const winnerPositions = checkWinner(state.board, state.mark);
    if (winnerPositions !== null) {
      state.winner = state.mark;
      state.winnerPositions = winnerPositions;

      const doneMessage: DoneMessage = {
        board: state.board,
        winner: state.winner,
        winnerPositions: state.winnerPositions,
        reason: 'win',
      };
      dispatcher.broadcastMessage(OpCode.DONE, JSON.stringify(doneMessage));

      recordMatchResult(nk, logger, state);
      state.playing = false;
      return { state };
    }

    // Check for draw
    if (state.moveCount === 9) {
      const doneMessage: DoneMessage = {
        board: state.board,
        winner: Mark.EMPTY,
        winnerPositions: [],
        reason: 'draw',
      };
      dispatcher.broadcastMessage(OpCode.DONE, JSON.stringify(doneMessage));

      state.playing = false;
      return { state };
    }

    // Continue — toggle mark
    state.mark = state.mark === Mark.X ? Mark.O : Mark.X;

    // Reset deadline if timed
    if (state.timed) {
      state.deadlineRemainingTicks = state.turnDurationTicks;
    }

    // Broadcast updated state
    const stateMessage: StateMessage = {
      board: state.board,
      mark: state.mark,
      marks: state.marks,
      deadlineRemainingTicks: state.deadlineRemainingTicks,
      playing: state.playing,
      playerUsernames: state.playerUsernames,
    };
    dispatcher.broadcastMessage(OpCode.STATE, JSON.stringify(stateMessage));
  }

  return { state };
};

const matchTerminate: nkruntime.MatchTerminateFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  graceSeconds: number
): { state: MatchState } | null {
  const stateMessage: StateMessage = {
    board: state.board,
    mark: state.mark,
    marks: state.marks,
    deadlineRemainingTicks: state.deadlineRemainingTicks,
    playing: state.playing,
    playerUsernames: state.playerUsernames,
  };
  dispatcher.broadcastMessage(OpCode.STATE, JSON.stringify(stateMessage));

  return null;
};

const matchSignal: nkruntime.MatchSignalFunction<MatchState> = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  dispatcher: nkruntime.MatchDispatcher,
  tick: number,
  state: MatchState,
  data: string
): { state: MatchState; data: string } | null {
  return { state, data: '' };
};
