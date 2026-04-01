import { Mark } from '../nakama/types';

interface PlayerInfoProps {
  username: string;
  mark: Mark;
  isCurrentTurn: boolean;
  label: string;
}

export function PlayerInfo({ username, mark, isCurrentTurn, label }: PlayerInfoProps) {
  const markChar = mark === Mark.X ? 'X' : mark === Mark.O ? 'O' : '?';
  const markColor = mark === Mark.X ? 'text-blue-500' : 'text-red-500';

  return (
    <div className={`flex items-center justify-between px-4 py-2 rounded-lg ${isCurrentTurn ? 'bg-green-50 border border-green-200' : 'bg-gray-50'}`}>
      <div>
        <div className="text-xs text-gray-400">{label}</div>
        <div className="font-semibold">{username}</div>
      </div>
      <div className={`text-2xl font-bold ${markColor}`}>{markChar}</div>
    </div>
  );
}
