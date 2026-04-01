const WINNING_POSITIONS: number[][] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8],
  [0, 3, 6], [1, 4, 7], [2, 5, 8],
  [0, 4, 8], [2, 4, 6],
];

function checkWinner(board: Mark[], mark: Mark): number[] | null {
  for (const pos of WINNING_POSITIONS) {
    if (board[pos[0]] === mark && board[pos[1]] === mark && board[pos[2]] === mark) {
      return pos;
    }
  }
  return null;
}

function connectedPlayers(presences: { [userId: string]: nkruntime.Presence }): number {
  return Object.keys(presences).length;
}
