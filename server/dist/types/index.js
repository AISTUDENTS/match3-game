"use strict";
/**
 * 消消乐游戏类型定义
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.WsMessageType = exports.GameState = exports.ItemType = exports.GemColor = void 0;
/** 宝石颜色类型 */
var GemColor;
(function (GemColor) {
    GemColor[GemColor["RED"] = 0] = "RED";
    GemColor[GemColor["BLUE"] = 1] = "BLUE";
    GemColor[GemColor["GREEN"] = 2] = "GREEN";
    GemColor[GemColor["YELLOW"] = 3] = "YELLOW";
    GemColor[GemColor["PURPLE"] = 4] = "PURPLE";
    GemColor[GemColor["ORANGE"] = 5] = "ORANGE";
    GemColor[GemColor["RAINBOW"] = 99] = "RAINBOW";
})(GemColor || (exports.GemColor = GemColor = {}));
/** 道具类型 */
var ItemType;
(function (ItemType) {
    ItemType["BOMB"] = "bomb";
    ItemType["REFRESH"] = "refresh";
    ItemType["TIME_EXTEND"] = "time";
    ItemType["HINT"] = "hint";
    ItemType["RAINBOW"] = "rainbow";
})(ItemType || (exports.ItemType = ItemType = {}));
/** 游戏状态 */
var GameState;
(function (GameState) {
    GameState["IDLE"] = "idle";
    GameState["PLAYING"] = "playing";
    GameState["PAUSED"] = "paused";
    GameState["GAME_OVER"] = "game_over";
    GameState["VICTORY"] = "victory";
})(GameState || (exports.GameState = GameState = {}));
/** WebSocket消息类型 */
var WsMessageType;
(function (WsMessageType) {
    // 房间管理
    WsMessageType["ROOM_CREATE"] = "room:create";
    WsMessageType["ROOM_JOIN"] = "room:join";
    WsMessageType["ROOM_LEAVE"] = "room:leave";
    WsMessageType["ROOM_UPDATE"] = "room:update";
    // 游戏操作
    WsMessageType["GAME_START"] = "game:start";
    WsMessageType["GAME_MOVE"] = "game:move";
    WsMessageType["GAME_SYNC"] = "game:sync";
    WsMessageType["GAME_END"] = "game:end";
    // 实时对战
    WsMessageType["TURN_START"] = "turn:start";
    WsMessageType["TURN_END"] = "turn:end";
    WsMessageType["TURN_TIMEOUT"] = "turn:timeout";
    // 系统
    WsMessageType["PING"] = "ping";
    WsMessageType["PONG"] = "pong";
    WsMessageType["ERROR"] = "error";
})(WsMessageType || (exports.WsMessageType = WsMessageType = {}));
//# sourceMappingURL=index.js.map