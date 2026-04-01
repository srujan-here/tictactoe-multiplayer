const InitModule: nkruntime.InitModule = function (
  ctx: nkruntime.Context,
  logger: nkruntime.Logger,
  nk: nkruntime.Nakama,
  initializer: nkruntime.Initializer
) {
  initializer.registerMatch('tictactoe', {
    matchInit,
    matchJoinAttempt,
    matchJoin,
    matchLeave,
    matchLoop,
    matchTerminate,
    matchSignal,
  });

  initializer.registerRpc('find_match', rpcFindMatch);
  initializer.registerRpc('get_leaderboard', rpcGetLeaderboard);

  setupLeaderboards(nk, logger);

  logger.info('Tic-Tac-Toe module loaded.');
};
