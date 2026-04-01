interface LobbyProps {
  username: string;
  onFindMatch: (timed: boolean) => void;
  onViewLeaderboard: () => void;
  searching: boolean;
}

export function Lobby({ username, onFindMatch, onViewLeaderboard, searching }: LobbyProps) {
  return (
    <div className="max-w-sm mx-auto text-center space-y-6">
      <div>
        <h2 className="text-xl text-gray-600">Welcome,</h2>
        <h1 className="text-2xl font-bold">{username}</h1>
      </div>

      <div className="space-y-3">
        <button
          onClick={() => onFindMatch(false)}
          disabled={searching}
          className="w-full py-4 px-6 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {searching ? 'Searching...' : 'Find Classic Game'}
        </button>
        <button
          onClick={() => onFindMatch(true)}
          disabled={searching}
          className="w-full py-4 px-6 bg-purple-600 text-white font-semibold rounded-xl hover:bg-purple-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {searching ? 'Searching...' : 'Find Timed Game (30s/turn)'}
        </button>
      </div>

      <button
        onClick={onViewLeaderboard}
        className="text-blue-500 hover:text-blue-700 underline text-sm"
      >
        View Leaderboard
      </button>

      {searching && (
        <div className="flex items-center justify-center space-x-2 text-gray-500">
          <div className="w-4 h-4 border-2 border-gray-400 border-t-transparent rounded-full animate-spin" />
          <span>Finding an opponent...</span>
        </div>
      )}
    </div>
  );
}
