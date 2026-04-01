const LEADERBOARD_ID = 'tictactoe_wins';

function setupLeaderboards(nk: nkruntime.Nakama, logger: nkruntime.Logger): void {
  try {
    nk.leaderboardCreate(
      LEADERBOARD_ID,
      true,                              // authoritative
      nkruntime.SortOrder.DESCENDING,    // sortOrder
      nkruntime.Operator.INCREMENTAL,    // operator
      undefined,                         // resetSchedule (no reset)
      undefined                          // metadata
    );
    logger.info('Leaderboard created: %s', LEADERBOARD_ID);
  } catch (e) {
    logger.error('Error creating leaderboard: %s', e);
  }
}

function recordMatchResult(
  nk: nkruntime.Nakama,
  logger: nkruntime.Logger,
  state: MatchState
): void {
  if (state.winner === Mark.EMPTY) {
    return;
  }

  // Find winner userId
  let winnerUserId: string | null = null;
  let winnerUsername: string = '';
  for (const userId in state.marks) {
    if (state.marks[userId] === state.winner) {
      winnerUserId = userId;
      winnerUsername = state.playerUsernames[userId] || '';
      break;
    }
  }

  if (winnerUserId === null) {
    logger.error('Could not find winner userId');
    return;
  }

  try {
    nk.leaderboardRecordWrite(
      LEADERBOARD_ID,
      winnerUserId,
      winnerUsername,
      1,          // score (incremented by operator)
      0           // subscore
    );
    logger.info('Recorded win for user %s', winnerUserId);
  } catch (e) {
    logger.error('Error recording match result: %s', e);
  }
}

const rpcGetLeaderboard: nkruntime.RpcFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  payload: string
): string {
  const result = nk.leaderboardRecordsList(LEADERBOARD_ID, undefined, 20);
  return JSON.stringify(result);
};
