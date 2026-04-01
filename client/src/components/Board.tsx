import { Cell } from './Cell';
import { Mark } from '../nakama/types';

interface BoardProps {
  board: Mark[];
  onCellClick: (position: number) => void;
  disabled: boolean;
  winnerPositions: number[];
}

export function Board({ board, onCellClick, disabled, winnerPositions }: BoardProps) {
  return (
    <div className="grid grid-cols-3 gap-2 max-w-xs mx-auto w-full">
      {board.map((cell, idx) => (
        <Cell
          key={idx}
          value={cell}
          onClick={() => onCellClick(idx)}
          disabled={disabled}
          highlight={winnerPositions.includes(idx)}
        />
      ))}
    </div>
  );
}
