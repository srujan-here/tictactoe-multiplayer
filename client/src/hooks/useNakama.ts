import { useState, useCallback } from 'react';
import type { Session, Socket } from '@heroiclabs/nakama-js';
import { authenticate, getSocket, disconnectSocket } from '../nakama/client';

export function useNakama() {
  const [session, setSession] = useState<Session | null>(null);
  const [socket, setSocket] = useState<Socket | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const connect = useCallback(async (username?: string) => {
    try {
      setLoading(true);
      setError(null);
      const sess = await authenticate(username);
      setSession(sess);
      const sock = await getSocket();
      setSocket(sock);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Connection failed');
    } finally {
      setLoading(false);
    }
  }, []);

  const disconnect = useCallback(() => {
    disconnectSocket();
    setSocket(null);
  }, []);

  return { session, socket, loading, error, connect, disconnect };
}
