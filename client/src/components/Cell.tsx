import { Mark } from '../nakama/types';

interface CellProps {
  value: Mark;
  onClick: () => void;
  disabled: boolean;
  highlight: boolean;
}

export function Cell({ value, onClick, disabled, highlight }: CellProps) {
  const content = value === Mark.X ? 'X' : value === Mark.O ? 'O' : '';
  const colorClass = value === Mark.X ? 'text-blue-500' : value === Mark.O ? 'text-red-500' : '';
  const bgClass = highlight ? 'bg-yellow-200' : 'bg-white';
  const hoverClass = !disabled && value === Mark.EMPTY ? 'hover:bg-gray-100 cursor-pointer' : 'cursor-default';

  return (
    <button
      onClick={onClick}
      disabled={disabled || value !== Mark.EMPTY}
      className={`aspect-square flex items-center justify-center text-4xl sm:text-5xl font-bold border-2 border-gray-300 rounded-lg transition-all duration-200 ${colorClass} ${bgClass} ${hoverClass} ${value !== Mark.EMPTY ? 'animate-pop' : ''}`}
    >
      {content}
    </button>
  );
}
