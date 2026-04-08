import { config } from 'dotenv';

// 加载测试环境变量
config({ path: '.env.test' });

// Mock Redis for tests
jest.mock('ioredis', () => {
  return jest.fn().mockImplementation(() => ({
    zadd: jest.fn().mockResolvedValue(1),
    zrevrange: jest.fn().mockResolvedValue([]),
    zscore: jest.fn().mockResolvedValue(null),
    zrevrank: jest.fn().mockResolvedValue(null),
    zcard: jest.fn().mockResolvedValue(0),
    expire: jest.fn().mockResolvedValue(1),
    keys: jest.fn().mockResolvedValue([]),
    del: jest.fn().mockResolvedValue(0),
    pipeline: jest.fn().mockReturnValue({
      zadd: jest.fn().mockReturnThis(),
      exec: jest.fn().mockResolvedValue([]),
    }),
    quit: jest.fn().mockResolvedValue(undefined),
    on: jest.fn(),
  }));
});

// 设置测试环境变量
process.env.NODE_ENV = 'test';
process.env.REDIS_URL = 'redis://localhost:6379';
process.env.PORT = '0'; // 使用随机端口进行测试

// 全局测试钩子 - 使用jest的全局函数
declare const global: {
  beforeAll: typeof beforeAll;
  afterAll: typeof afterAll;
};

// 全局测试前准备
global.beforeAll(() => {
  // 全局测试前准备
});

// 全局测试后清理
global.afterAll(() => {
  // 全局测试后清理
});
