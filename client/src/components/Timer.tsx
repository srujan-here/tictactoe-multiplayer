interface TimerProps {
  secondsRemaining: number | null;
  isMyTurn: boolean;
}

export function Timer({ secondsRemaining, isMyTurn }: TimerProps) {
  if (secondsRemaining === null) return null;

  const urgent = secondsRemaining <= 10;
  const label = isMyTurn ? 'Your time' : "Opponent's time";

  return (
    <div className={`text-center py-2 rounded-lg ${urgent ? 'bg-red-50' : 'bg-gray-50'}`}>
      <div className="text-sm text-gray-500">{label}</div>
      <div className={`text-2xl font-mono font-bold ${urgent ? 'text-red-500 animate-pulse' : 'text-gray-800'}`}>
        {secondsRemaining}s
      </div>
    </div>
  );
}
