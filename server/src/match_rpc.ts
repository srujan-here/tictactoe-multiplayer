const rpcFindMatch: nkruntime.RpcFunction = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  payload: string
): string {
  if (!ctx.userId) throw Error('No user ID in context');

  let request: { timed?: boolean } = {};
  if (payload && payload !== '') {
    request = JSON.parse(payload);
  }
  const timedVal = request.timed ? 1 : 0;

  // Search for open matches with matching mode
  const query = '+label.open:1 +label.timed:' + timedVal;
  const matches = nk.matchList(10, true, null, null, 1, query);

  if (matches.length > 0) {
    return JSON.stringify({ matchIds: [matches[0].matchId] });
  }

  // No open match — create one
  const matchId = nk.matchCreate('tictactoe', { timed: timedVal.toString() });
  return JSON.stringify({ matchIds: [matchId] });
};
