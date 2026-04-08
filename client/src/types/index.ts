/**
 * 类型定义
 */

export interface GameConfig {
    width: number;
    height: number;
    boardSize: number;
    gemSize: number;
    colors: string[];
}

export interface Gem {
    row: number;
    col: number;
    color: string;
    type: 'normal' | 'bomb' | 'row' | 'col' | 'rainbow';
    x: number;
    y: number;
    targetX: number;
    targetY: number;
    isAnimating: boolean;
    scale: number;
}

export interface Position {
    row: number;
    col: number;
}

export interface GameState {
    currentScreen: ScreenType;
    score: number;
    moves: number;
    timeLeft: number;
    level: number;
    combo: number;
    isPlaying: boolean;
    coins: number;
    selectedGems: Gem[];
    matchedGems: Gem[];
    items: {
        hammer: number;
        bomb: number;
        shuffle: number;
        time: number;
        hint: number;
    };
}

export enum ScreenType {
    MAIN_MENU = 'MAIN_MENU',
    LEVEL_SELECT = 'LEVEL_SELECT',
    GAME = 'GAME',
    SHOP = 'SHOP',
    LEADERBOARD = 'LEADERBOARD',
    MULTIPLAYER = 'MULTIPLAYER',
    VICTORY = 'VICTORY',
    GAME_OVER = 'GAME_OVER'
}

export interface Player {
    id: string;
    name: string;
    avatar: string;
    score: number;
    rank: number;
}

export interface Room {
    id: string;
    name: string;
    host: Player;
    players: Player[];
    status: 'waiting' | 'playing' | 'ended';
    maxPlayers: number;
}

export interface MatchResult {
    winner: Player;
    scores: Map<string, number>;
    duration: number;
}
