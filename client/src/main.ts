/**
 * 消消乐游戏 - 入口文件
 * Match3 Game Client Entry
 */

import { Game } from './core/Game';
import './styles/main.css';

// 游戏配置
const config = {
    width: 800,
    height: 1200,
    boardSize: 8,
    gemSize: 80,
    colors: ['#FF6B6B', '#4ECDC4', '#45B7D1', '#FFA07A', '#98D8C8', '#C7CEEA', '#F7DC6F']
};

// 启动游戏
window.addEventListener('DOMContentLoaded', () => {
    const canvas = document.getElementById('gameCanvas') as HTMLCanvasElement;
    const game = new Game(canvas, config);
    game.init();
});
