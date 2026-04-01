import { useState, useCallback, useEffect, useRef } from 'react';
import type { Session, Socket, MatchData } from '@heroiclabs/nakama-js';
import { client } from '../nakama/client';
import { OpCode, Mark } from '../nakama/types';

interface MatchState {
  matchId: string | null;
  board: Mark[];
  myMark: Mark;
  currentTurn: Mark;
  marks: { [userId: string]: Mark };
  winner: Mark | null;
  winnerPositions: number[];
  playing: boolean;
  searching: boolean;
  opponent: string | null;
  secondsRemaining: number | null;
  timed: boolean;
  reason: string | null;
}

const initialState: MatchState = {
  matchId: null,
  board: Array(9).fill(Mark.EMPTY),
  myMark: Mark.EMPTY,
  currentTurn: Mark.X,
  marks: {},
  winner: null,
  winnerPositions: [],
  playing: false,
  searching: false,
  opponent: null,
  secondsRemaining: null,
  timed: false,
  reason: null,
};

export function useMatch(session: Session | null, socket: Socket | null) {
  const [state, setState] = useState<MatchState>(initialState);
  const stateRef = useRef(state);
  stateRef.current = state;

  // Listen for match data
  useEffect(() => {
    if (!socket || !session) return;

    socket.onmatchdata = (matchData: MatchData) => {
      const data = JSON.parse(new TextDecoder().decode(matchData.data as Uint8Array));

      switch (matchData.op_code) {
        case OpCode.STATE: {
          const myMark = data.marks?.[session.user_id!] || stateRef.current.myMark;
          // Find opponent username from presences or marks
          let opponent = stateRef.current.opponent;
          if (data.playerUsernames) {
            for (const uid of Object.keys(data.playerUsernames)) {
              if (uid !== session.user_id) {
                opponent = data.playerUsernames[uid];
              }
            }
          }
          setState(prev => ({
            ...prev,
            board: data.board,
            currentTurn: data.mark,
            marks: data.marks || prev.marks,
            myMark,
            playing: true,
            searching: false,
            opponent,
          }));
          break;
        }
        case OpCode.DONE: {
          setState(prev => ({
            ...prev,
            board: data.board,
            winner: data.winner,
            winnerPositions: data.winnerPositions || [],
            playing: false,
            reason: data.reason || null,
            secondsRemaining: null,
          }));
          break;
        }
        case OpCode.REJECTED: {
          console.warn('Move rejected:', data.reason);
          break;
        }
        case OpCode.COUNTDOWN: {
          setState(prev => ({
            ...prev,
            secondsRemaining: data.secondsRemaining,
          }));
          break;
        }
      }
    };

    socket.onmatchpresence = (event) => {
      if (event.joins) {
        for (const join of event.joins) {
          if (join.user_id !== session.user_id) {
            setState(prev => ({ ...prev, opponent: join.username }));
          }
        }
      }
      if (event.leaves) {
        for (const leave of event.leaves) {
          if (leave.user_id !== session.user_id) {
            // Opponent left — server will handle forfeit via matchLeave
          }
        }
      }
    };

    return () => {
      socket.onmatchdata = () => {};
      socket.onmatchpresence = () => {};
    };
  }, [socket, session]);

  const findMatch = useCallback(async (timed: boolean) => {
    if (!session || !socket) return;

    setState({ ...initialState, searching: true, timed });

    try {
      const response = await client.rpc(session, 'find_match', { timed });
      const result = response.payload as any;
      const matchId = result.matchIds[0];

      await socket.joinMatch(matchId);

      setState(prev => ({
        ...prev,
        matchId,
        searching: false,
      }));
    } catch (err: unknown) {
      console.error('Failed to find match:', err);
      setState(prev => ({ ...prev, searching: false }));
    }
  }, [session, socket]);

  const makeMove = useCallback(async (position: number) => {
    if (!socket || !state.matchId || !state.playing) return;
    if (state.currentTurn !== state.myMark) return;
    if (state.board[position] !== Mark.EMPTY) return;

    await socket.sendMatchState(state.matchId, OpCode.MOVE, JSON.stringify({ position }));
  }, [socket, state.matchId, state.playing, state.currentTurn, state.myMark, state.board]);

  const leaveMatch = useCallback(async () => {
    if (!socket || !state.matchId) return;
    await socket.leaveMatch(state.matchId);
    setState(initialState);
  }, [socket, state.matchId]);

  const isMyTurn = state.playing && state.currentTurn === state.myMark;

  return {
    ...state,
    isMyTurn,
    findMatch,
    makeMove,
    leaveMatch,
  };
}
