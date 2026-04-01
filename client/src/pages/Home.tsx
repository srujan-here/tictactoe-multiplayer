import { useState } from 'react';
import type { Session, Socket } from '@heroiclabs/nakama-js';
import { Board } from '../components/Board';
import { GameStatus } from '../components/GameStatus';
import { Timer } from '../components/Timer';
import { PlayerInfo } from '../components/PlayerInfo';
import { Lobby } from '../components/Lobby';
import { Leaderboard } from '../components/Leaderboard';
import { useMatch } from '../hooks/useMatch';
import { useLeaderboard } from '../hooks/useLeaderboard';
import { Mark } from '../nakama/types';

type View = 'lobby' | 'game' | 'leaderboard';

interface HomeProps {
  session: Session;
  socket: Socket;
}

export function Home({ session, socket }: HomeProps) {
  const [view, setView] = useState<View>('lobby');
  const match = useMatch(session, socket);
  const leaderboard = useLeaderboard(session);

  const handleFindMatch = (timed: boolean) => {
    match.findMatch(timed);
    setView('game');
  };

  const handleViewLeaderboard = () => {
    leaderboard.fetchLeaderboard();
    setView('leaderboard');
  };

  const handleBackToLobby = () => {
    if (match.matchId && !match.playing && match.winner !== null) {
      match.leaveMatch();
    }
    setView('lobby');
  };

  const opponentMark = match.myMark === Mark.X ? Mark.O : Mark.X;

  if (view === 'leaderboard') {
    return (
      <div className="p-4">
        <Leaderboard
          records={leaderboard.records}
          loading={leaderboard.loading}
          currentUserId={session.user_id}
          onClose={() => setView('lobby')}
          onRefresh={leaderboard.fetchLeaderboard}
        />
      </div>
    );
  }

  if (view === 'game') {
    return (
      <div className="p-4 max-w-sm mx-auto space-y-4">
        {match.opponent && (
          <PlayerInfo
            username={match.opponent}
            mark={opponentMark}
            isCurrentTurn={match.playing && match.currentTurn === opponentMark}
            label="Opponent"
          />
        )}

        {match.timed && match.playing && (
          <Timer secondsRemaining={match.secondsRemaining} isMyTurn={match.isMyTurn} />
        )}

        <Board
          board={match.board}
          onCellClick={match.makeMove}
          disabled={!match.isMyTurn || !match.playing}
          winnerPositions={match.winnerPositions}
        />

        <GameStatus
          playing={match.playing}
          isMyTurn={match.isMyTurn}
          myMark={match.myMark}
          winner={match.winner}
          reason={match.reason}
          opponent={match.opponent}
          searching={match.searching}
        />

        <PlayerInfo
          username={session.username || 'You'}
          mark={match.myMark}
          isCurrentTurn={match.isMyTurn && match.playing}
          label="You"
        />

        {(match.winner !== null || (!match.playing && !match.searching && !match.matchId)) && (
          <div className="space-y-2">
            <button
              onClick={() => handleFindMatch(match.timed)}
              className="w-full py-3 bg-blue-600 text-white font-semibold rounded-xl hover:bg-blue-700 transition-colors"
            >
              Play Again
            </button>
            <button
              onClick={handleBackToLobby}
              className="w-full py-3 bg-gray-200 text-gray-700 font-semibold rounded-xl hover:bg-gray-300 transition-colors"
            >
              Back to Lobby
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="p-4">
      <Lobby
        username={session.username || 'Player'}
        onFindMatch={handleFindMatch}
        onViewLeaderboard={handleViewLeaderboard}
        searching={match.searching}
      />
    </div>
  );
}
