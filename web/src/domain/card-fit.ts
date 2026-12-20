export interface Room {
  readonly width: number;
  readonly height: number;
  readonly gap: number;
}

export function bestCardWidth(count: number, room: Room, ratio: number, maxWidth: number): number {
  let best = 0;
  for (let columns = 1; columns <= Math.max(1, count); columns += 1) {
    const rows = Math.ceil(count / columns);
    const byWidth = (room.width - room.gap * (columns - 1)) / columns;
    const byHeight = (room.height - room.gap * (rows - 1)) / rows / ratio;
    best = Math.max(best, Math.min(byWidth, byHeight, maxWidth));
  }
  return Math.max(0, Math.floor(best));
}

export function balancedColumns(count: number, room: Room, width: number): number {
  const fitting = Math.max(1, Math.floor((room.width + room.gap + 1) / (width + room.gap)));
  const rows = Math.ceil(count / Math.min(count, fitting));
  return Math.ceil(count / rows);
}

export interface GroupFrame {
  readonly width: number;
  readonly height: number;
}

export function bestGroupedCardWidth(
  groups: readonly number[],
  room: Room,
  ratio: number,
  maxWidth: number,
  frameOf: (cards: number) => GroupFrame,
): number {
  let low = 0;
  let high = Math.floor(maxWidth);
  while (low < high) {
    const middle = Math.ceil((low + high) / 2);
    if (groupsFit(groups, room, ratio, middle, frameOf)) low = middle;
    else high = middle - 1;
  }
  return low;
}

function groupsFit(
  groups: readonly number[],
  room: Room,
  ratio: number,
  width: number,
  frameOf: (cards: number) => GroupFrame,
): boolean {
  let used = 0;
  let rowWidth = 0;
  let rowHeight = 0;
  for (const cards of groups) {
    const frame = frameOf(cards);
    const perLine = Math.min(cards, Math.floor((room.width - frame.width + room.gap) / (width + room.gap)));
    if (perLine < 1) return false;
    const lines = Math.ceil(cards / perLine);
    const groupWidth = perLine * width + (perLine - 1) * room.gap + frame.width;
    const groupHeight = lines * width * ratio + (lines - 1) * room.gap + frame.height;
    if (rowWidth > 0 && rowWidth + room.gap + groupWidth > room.width) {
      used += rowHeight + room.gap;
      rowWidth = 0;
      rowHeight = 0;
    }
    rowWidth += (rowWidth > 0 ? room.gap : 0) + groupWidth;
    rowHeight = Math.max(rowHeight, groupHeight);
  }
  return used + rowHeight <= room.height;
}
