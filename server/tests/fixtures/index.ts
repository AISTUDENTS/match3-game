/**
 * 测试数据生成器和固定装置
 */

import { Gem, GemColor, Board, Position, Move, LevelConfig, LevelProgress, ItemType, MatchResult } from '../../src/types';

// 固定种子，确保测试可重复
let seed = 12345;

export function setTestSeed(s: number): void {
  seed = s;
}

export function resetSeed(): void {
  seed = 12345;
}

// 简单的伪随机数生成器（用于测试稳定性）
export function random(): number {
  seed = (seed * 9301 + 49297) % 233280;
  return seed / 233280;
}

// 生成固定颜色（用于测试稳定性）
export function randomColor(): GemColor {
  const colors = [GemColor.RED, GemColor.BLUE, GemColor.GREEN, GemColor.YELLOW, GemColor.PURPLE, GemColor.ORANGE];
  return colors[Math.floor(random() * colors.length)];
}

// ==================== 宝石 Fixtures ====================

export function createGem(color: GemColor, id?: string, isObstacle?: boolean, isSpecial?: boolean): Gem {
  return {
    id: id || `gem-${Math.random().toString(36).substr(2, 9)}`,
    color,
    isObstacle,
    isSpecial,
  };
}

export function createRedGem(id?: string): Gem {
  return createGem(GemColor.RED, id);
}

export function createBlueGem(id?: string): Gem {
  return createGem(GemColor.BLUE, id);
}

export function createGreenGem(id?: string): Gem {
  return createGem(GemColor.GREEN, id);
}

export function createYellowGem(id?: string): Gem {
  return createGem(GemColor.YELLOW, id);
}

export function createPurpleGem(id?: string): Gem {
  return createGem(GemColor.PURPLE, id);
}

export function createOrangeGem(id?: string): Gem {
  return createGem(GemColor.ORANGE, id);
}

export function createRainbowGem(id?: string): Gem {
  return createGem(GemColor.RAINBOW, id, false, true);
}

export function createObstacle(id?: string): Gem {
  return createGem(GemColor.RED, id, true);
}

// ==================== 棋盘 Fixtures ====================

export function createEmptyBoard(size: number = 8): Board {
  return {
    gems: Array(size).fill(null).map(() => Array(size).fill(null)),
    size,
  };
}

export function createBoardWithColors(size: number, colors: GemColor[][]): Board {
  const gems: (Gem | null)[][] = [];
  for (let row = 0; row < size; row++) {
    gems[row] = [];
    for (let col = 0; col < size; col++) {
      if (colors[row] && colors[row][col] !== undefined) {
        gems[row][col] = createGem(colors[row][col], `gem-${row}-${col}`);
      } else {
        gems[row][col] = null;
      }
    }
  }
  return { gems, size };
}

// 创建一个包含水平三连的棋盘
export function createBoardWithHorizontalMatch(size: number = 8): Board {
  const colors: GemColor[][] = Array(size).fill(null).map(() => Array(size).fill(GemColor.BLUE));
  // 第一行前三格为红色，形成三连
  colors[0][0] = GemColor.RED;
  colors[0][1] = GemColor.RED;
  colors[0][2] = GemColor.RED;
  return createBoardWithColors(size, colors);
}

// 创建一个包含垂直三连的棋盘
export function createBoardWithVerticalMatch(size: number = 8): Board {
  const colors: GemColor[][] = Array(size).fill(null).map(() => Array(size).fill(GemColor.BLUE));
  // 第一列前三格为红色，形成三连
  colors[0][0] = GemColor.RED;
  colors[1][0] = GemColor.RED;
  colors[2][0] = GemColor.RED;
  return createBoardWithColors(size, colors);
}

// 创建一个包含T型匹配的棋盘
export function createBoardWithTMatch(size: number = 8): Board {
  const colors: GemColor[][] = Array(size).fill(null).map(() => Array(size).fill(GemColor.BLUE));
  // 创建T型：横向3个，纵向3个，中心重合
  colors[1][1] = GemColor.RED;
  colors[1][2] = GemColor.RED;
  colors[1][3] = GemColor.RED;
  colors[0][2] = GemColor.RED;
  colors[2][2] = GemColor.RED;
  return createBoardWithColors(size, colors);
}

// 创建一个包含L型匹配的棋盘
export function createBoardWithLMatch(size: number = 8): Board {
  const colors: GemColor[][] = Array(size).fill(null).map(() => Array(size).fill(GemColor.BLUE));
  // 创建L型
  colors[0][0] = GemColor.RED;
  colors[1][0] = GemColor.RED;
  colors[2][0] = GemColor.RED;
  colors[2][1] = GemColor.RED;
  colors[2][2] = GemColor.RED;
  return createBoardWithColors(size, colors);
}

// 创建一个没有匹配的棋盘
export function createBoardWithoutMatches(size: number = 8): Board {
  const colors: GemColor[][] = [];
  for (let row = 0; row < size; row++) {
    colors[row] = [];
    for (let col = 0; col < size; col++) {
      // 交替颜色，确保没有三个连续相同
      colors[row][col] = (row + col) % 6 as GemColor;
    }
  }
  return createBoardWithColors(size, colors);
}

// 创建带障碍物的棋盘
export function createBoardWithObstacles(obstacles: Position[], size: number = 8): Board {
  const board = createBoardWithoutMatches(size);
  for (const pos of obstacles) {
    if (pos.row < size && pos.col < size) {
      board.gems[pos.row][pos.col] = createObstacle(`obstacle-${pos.row}-${pos.col}`);
    }
  }
  return board;
}

// ==================== 位置和移动 Fixtures ====================

export function createPosition(row: number, col: number): Position {
  return { row, col };
}

export function createMove(from: Position, to: Position): Move {
  return { from, to };
}

export function createAdjacentMove(row: number, col: number, direction: 'up' | 'down' | 'left' | 'right'): Move {
  const from = createPosition(row, col);
  let to: Position;
  
  switch (direction) {
    case 'up': to = createPosition(row - 1, col); break;
    case 'down': to = createPosition(row + 1, col); break;
    case 'left': to = createPosition(row, col - 1); break;
    case 'right': to = createPosition(row, col + 1); break;
  }
  
  return createMove(from, to);
}

// ==================== 关卡 Fixtures ====================

export function createMockLevelConfig(levelId: number = 1): LevelConfig {
  return {
    levelId,
    targetScore: 1000 * Math.pow(1.15, levelId - 1),
    maxMoves: Math.max(15, 25 - (levelId - 1) * 0.15),
    timeLimit: levelId >= 20 ? 120 - Math.min(60, (levelId - 20) * 2) : undefined,
    obstacles: levelId >= 5 ? [{ row: 3, col: 3 }, { row: 4, col: 4 }] : undefined,
    specialGems: levelId >= 10,
    difficulty: Math.min(10, Math.pow(1.08, levelId - 1)),
  };
}

export function createMockLevelProgress(levelId: number = 1, unlocked: boolean = true): LevelProgress {
  return {
    levelId,
    stars: unlocked ? Math.floor(Math.random() * 4) : 0,
    bestScore: unlocked ? Math.floor(Math.random() * 5000) : 0,
    unlocked,
    completedAt: unlocked ? new Date() : undefined,
  };
}

// ==================== 匹配结果 Fixtures ====================

export function createMockMatchResult(positions: Position[], color: GemColor): MatchResult {
  return {
    positions,
    color,
    length: positions.length,
  };
}

// ==================== 道具 Fixtures ====================

export function createMockItems(): { type: ItemType; count: number }[] {
  return [
    { type: ItemType.BOMB, count: 3 },
    { type: ItemType.REFRESH, count: 3 },
    { type: ItemType.TIME_EXTEND, count: 3 },
    { type: ItemType.HINT, count: 5 },
    { type: ItemType.RAINBOW, count: 1 },
  ];
}

// ==================== 测试数据生成器 ====================

export function generateRandomBoard(size: number = 8, fillRate: number = 1): Board {
  resetSeed();
  const gems: (Gem | null)[][] = [];
  for (let row = 0; row < size; row++) {
    gems[row] = [];
    for (let col = 0; col < size; col++) {
      if (random() < fillRate) {
        gems[row][col] = createGem(randomColor(), `gem-${row}-${col}`);
      } else {
        gems[row][col] = null;
      }
    }
  }
  return { gems, size };
}

export function generateMultipleBoards(count: number, size: number = 8): Board[] {
  return Array(count).fill(null).map((_, i) => {
    setTestSeed(12345 + i);
    return generateRandomBoard(size);
  });
}

// ==================== 辅助函数 ====================

export function boardToString(board: Board): string {
  const colorMap: Record<GemColor, string> = {
    [GemColor.RED]: 'R',
    [GemColor.BLUE]: 'B',
    [GemColor.GREEN]: 'G',
    [GemColor.YELLOW]: 'Y',
    [GemColor.PURPLE]: 'P',
    [GemColor.ORANGE]: 'O',
    [GemColor.RAINBOW]: '*',
  };

  return board.gems.map((row: (Gem | null)[]) => 
    row.map((gem: Gem | null) => {
      if (!gem) return '.';
      if (gem.isObstacle) return 'X';
      return colorMap[gem.color] || '?';
    }).join(' ')
  ).join('\n');
}

export function cloneBoard(board: Board): Board {
  return {
    gems: board.gems.map(row => [...row]),
    size: board.size,
  };
}
