"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __exportStar = (this && this.__exportStar) || function(m, exports) {
    for (var p in m) if (p !== "default" && !Object.prototype.hasOwnProperty.call(exports, p)) __createBinding(exports, m, p);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = void 0;
// 核心系统
__exportStar(require("./engine/GameEngine"), exports);
__exportStar(require("./levels/LevelSystem"), exports);
__exportStar(require("./items/ItemSystem"), exports);
__exportStar(require("./score/ScoreSystem"), exports);
__exportStar(require("./leaderboard/LeaderboardSystem"), exports);
__exportStar(require("./battle/BattleSystem"), exports);
// 用户认证
__exportStar(require("./user"), exports);
var auth_1 = require("./middleware/auth");
Object.defineProperty(exports, "authenticate", { enumerable: true, get: function () { return auth_1.authenticate; } });
// 类型
__exportStar(require("./types"), exports);
//# sourceMappingURL=index.js.map