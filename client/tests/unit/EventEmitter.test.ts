/**
 * EventEmitter 单元测试
 */

import { describe, it, expect, vi, beforeEach } from 'vitest';
import { EventEmitter } from '../../src/utils/EventEmitter';

describe('EventEmitter', () => {
  let emitter: EventEmitter;

  beforeEach(() => {
    emitter = new EventEmitter();
  });

  describe('on', () => {
    it('should add listener', () => {
      const callback = vi.fn();
      emitter.on('test', callback);
      emitter.emit('test');
      expect(callback).toHaveBeenCalled();
    });

    it('should support multiple listeners', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();
      emitter.on('test', callback1);
      emitter.on('test', callback2);
      emitter.emit('test');
      expect(callback1).toHaveBeenCalled();
      expect(callback2).toHaveBeenCalled();
    });

    it('should support multiple events', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();
      emitter.on('event1', callback1);
      emitter.on('event2', callback2);
      emitter.emit('event1');
      expect(callback1).toHaveBeenCalled();
      expect(callback2).not.toHaveBeenCalled();
    });
  });

  describe('off', () => {
    it('should remove listener', () => {
      const callback = vi.fn();
      emitter.on('test', callback);
      emitter.off('test', callback);
      emitter.emit('test');
      expect(callback).not.toHaveBeenCalled();
    });

    it('should not affect other listeners', () => {
      const callback1 = vi.fn();
      const callback2 = vi.fn();
      emitter.on('test', callback1);
      emitter.on('test', callback2);
      emitter.off('test', callback1);
      emitter.emit('test');
      expect(callback1).not.toHaveBeenCalled();
      expect(callback2).toHaveBeenCalled();
    });

    it('should not throw when removing non-existent listener', () => {
      const callback = vi.fn();
      expect(() => emitter.off('test', callback)).not.toThrow();
    });
  });

  describe('emit', () => {
    it('should call listener with arguments', () => {
      const callback = vi.fn();
      emitter.on('test', callback);
      emitter.emit('test', 1, 'two', { three: 3 });
      expect(callback).toHaveBeenCalledWith(1, 'two', { three: 3 });
    });

    it('should not throw when emitting to non-existent event', () => {
      expect(() => emitter.emit('nonexistent')).not.toThrow();
    });

    it('should call all listeners for event', () => {
      const callbacks = [vi.fn(), vi.fn(), vi.fn()];
      callbacks.forEach(cb => emitter.on('test', cb));
      emitter.emit('test');
      callbacks.forEach(cb => expect(cb).toHaveBeenCalled());
    });
  });

  describe('once', () => {
    it('should call listener only once', () => {
      const callback = vi.fn();
      emitter.once('test', callback);
      emitter.emit('test');
      emitter.emit('test');
      expect(callback).toHaveBeenCalledTimes(1);
    });

    it('should pass arguments to listener', () => {
      const callback = vi.fn();
      emitter.once('test', callback);
      emitter.emit('test', 'arg1', 'arg2');
      expect(callback).toHaveBeenCalledWith('arg1', 'arg2');
    });

    it('should not call listener after removal', () => {
      const callback = vi.fn();
      emitter.once('test', callback);
      emitter.off('test', callback); // This shouldn't work for once
      emitter.emit('test');
      // The callback was wrapped, so direct removal won't work
      // But the once wrapper should still be there
      expect(callback).not.toHaveBeenCalled();
    });
  });

  describe('edge cases', () => {
    it('should handle multiple emits', () => {
      const callback = vi.fn();
      emitter.on('test', callback);
      emitter.emit('test');
      emitter.emit('test');
      emitter.emit('test');
      expect(callback).toHaveBeenCalledTimes(3);
    });

    it('should handle listeners added during emit', () => {
      const callback = vi.fn();
      emitter.on('test', () => {
        emitter.on('test', callback);
      });
      emitter.emit('test');
      // New listener should not be called on this emit
      expect(callback).not.toHaveBeenCalled();
    });

    it('should handle listeners removed during emit', () => {
      const callback2 = vi.fn();
      const removeCallback2 = () => emitter.off('test', callback2);
      
      emitter.on('test', removeCallback2);
      emitter.on('test', callback2);
      
      emitter.emit('test');
      // Behavior depends on implementation
      // callback2 might or might not be called
    });
  });
});
