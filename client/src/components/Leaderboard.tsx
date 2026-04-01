interface LeaderboardRecord {
  ownerId: string;
  username: string;
  score: number;
  rank: number;
}

interface LeaderboardProps {
  records: LeaderboardRecord[];
  loading: boolean;
  currentUserId: string | undefined;
  onClose: () => void;
  onRefresh: () => void;
}

export function Leaderboard({ records, loading, currentUserId, onClose, onRefresh }: LeaderboardProps) {
  return (
    <div className="max-w-md mx-auto">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold">Leaderboard</h2>
        <div className="space-x-2">
          <button onClick={onRefresh} disabled={loading} className="text-sm text-blue-500 hover:text-blue-700">
            {loading ? 'Loading...' : 'Refresh'}
          </button>
          <button onClick={onClose} className="text-sm text-gray-500 hover:text-gray-700">
            Back
          </button>
        </div>
      </div>

      {records.length === 0 ? (
        <div className="text-center text-gray-400 py-8">No records yet. Play some games!</div>
      ) : (
        <div className="border rounded-xl overflow-hidden">
          <table className="w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-sm text-gray-500">#</th>
                <th className="px-4 py-2 text-left text-sm text-gray-500">Player</th>
                <th className="px-4 py-2 text-right text-sm text-gray-500">Wins</th>
              </tr>
            </thead>
            <tbody>
              {records.map((record, idx) => (
                <tr
                  key={record.ownerId}
                  className={`border-t ${record.ownerId === currentUserId ? 'bg-blue-50 font-semibold' : ''}`}
                >
                  <td className="px-4 py-3 text-gray-600">{record.rank || idx + 1}</td>
                  <td className="px-4 py-3">
                    {record.username}
                    {record.ownerId === currentUserId && ' \u2605'}
                  </td>
                  <td className="px-4 py-3 text-right font-mono">{record.score}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
