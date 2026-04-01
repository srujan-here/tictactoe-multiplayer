import { useState, useCallback } from 'react';
import type { Session } from '@heroiclabs/nakama-js';
import { client } from '../nakama/client';

interface LeaderboardRecord {
  ownerId: string;
  username: string;
  score: number;
  rank: number;
}

export function useLeaderboard(session: Session | null) {
  const [records, setRecords] = useState<LeaderboardRecord[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchLeaderboard = useCallback(async () => {
    if (!session) return;
    setLoading(true);
    try {
      const response = await client.rpc(session, 'get_leaderboard', {});
      const data = response.payload as any;
      const parsed = (data.records || []).map((r: any, idx: number) => ({
        ownerId: r.ownerId,
        username: r.username?.value || r.username || 'Anonymous',
        score: Number(r.score) || 0,
        rank: r.rank || idx + 1,
      }));
      setRecords(parsed);
    } catch (err) {
      console.error('Failed to fetch leaderboard:', err);
    } finally {
      setLoading(false);
    }
  }, [session]);

  return { records, loading, fetchLeaderboard };
}
