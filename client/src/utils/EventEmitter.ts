/**
 * 事件发射器基类
 * Event Emitter Base Class
 */

// 事件处理器类型
type EventCallback<T = unknown> = (data: T) => void;

// 事件映射接口 (由子类扩展)
export interface EventMap {
  [key: string]: unknown;
}

export class EventEmitter<Events extends EventMap = EventMap> {
    private listeners: Map<keyof Events, Array<EventCallback<Events[keyof Events]>>> = new Map();

    on<K extends keyof Events>(event: K, callback: EventCallback<Events[K]>): void {
        if (!this.listeners.has(event)) {
            this.listeners.set(event, []);
        }
        this.listeners.get(event)!.push(callback as EventCallback<Events[keyof Events]>);
    }

    off<K extends keyof Events>(event: K, callback: EventCallback<Events[K]>): void {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            const index = callbacks.indexOf(callback as EventCallback<Events[keyof Events]>);
            if (index > -1) {
                callbacks.splice(index, 1);
            }
        }
    }

    emit<K extends keyof Events>(event: K, data: Events[K]): void {
        const callbacks = this.listeners.get(event);
        if (callbacks) {
            callbacks.forEach(callback => callback(data));
        }
    }

    once<K extends keyof Events>(event: K, callback: EventCallback<Events[K]>): void {
        const onceCallback = (data: Events[K]) => {
            this.off(event, onceCallback as EventCallback<Events[K]>);
            callback(data);
        };
        this.on(event, onceCallback as EventCallback<Events[K]>);
    }

    removeAllListeners(): void {
        this.listeners.clear();
    }
}

export default EventEmitter;
