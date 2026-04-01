import { Mark } from '../nakama/types';

interface GameStatusProps {
  playing: boolean;
  isMyTurn: boolean;
  myMark: Mark;
  winner: Mark | null;
  reason: string | null;
  opponent: string | null;
  searching: boolean;
}

export function GameStatus({ playing, isMyTurn, myMark, winner, reason, opponent, searching }: GameStatusProps) {
  if (searching) {
    return (
      <div className="text-center py-4">
        <div className="animate-pulse text-lg text-gray-600">Finding opponent...</div>
        <div className="mt-2 text-sm text-gray-400">Usually takes 30 seconds</div>
      </div>
    );
  }

  if (!playing && winner === null && !searching) {
    return (
      <div className="text-center py-4">
        <div className="text-gray-500">Waiting for opponent to join...</div>
      </div>
    );
  }

  if (winner !== null) {
    let message: string;
    let emoji: string;
    if (winner === Mark.EMPTY) {
      message = "It's a draw!";
      emoji = "\uD83E\uDD1D";
    } else if (winner === myMark) {
      message = reason === 'forfeit' || reason === 'timeout' ? 'You win! Opponent ' + reason : 'You win!';
      emoji = "\uD83C\uDF89";
    } else {
      message = reason === 'timeout' ? "Time's up! You lose." : 'You lose!';
      emoji = "\uD83D\uDE14";
    }
    return (
      <div className="text-center py-4">
        <div className="text-3xl mb-2">{emoji}</div>
        <div className="text-xl font-bold">{message}</div>
      </div>
    );
  }

  return (
    <div className="text-center py-4">
      <div className={`text-lg font-semibold ${isMyTurn ? 'text-green-600' : 'text-gray-500'}`}>
        {isMyTurn ? "Your turn" : `${opponent || "Opponent"}'s turn`}
      </div>
      <div className="text-sm text-gray-400 mt-1">
        You are <span className={myMark === Mark.X ? 'text-blue-500 font-bold' : 'text-red-500 font-bold'}>
          {myMark === Mark.X ? 'X' : 'O'}
        </span>
      </div>
    </div>
  );
}
