/**
 * 音效管理器
 * 处理游戏音效和背景音乐
 */

export class AudioManager {
    private context: AudioContext | null = null;
    private sounds: Map<string, AudioBuffer> = new Map();
    private bgm: HTMLAudioElement | null = null;
    private enabled: boolean = true;
    private volume: number = 0.5;

    constructor() {
        this.loadSettings();
    }

    // 初始化音频上下文（需要用户交互后调用）
    init(): void {
        if (!this.context) {
            this.context = new (window.AudioContext || (window as any).webkitAudioContext)();
        }
        if (this.context.state === 'suspended') {
            this.context.resume();
        }
    }

    // 播放音效
    playSound(name: string): void {
        if (!this.enabled || !this.context) return;

        const buffer = this.sounds.get(name);
        if (buffer) {
            const source = this.context.createBufferSource();
            source.buffer = buffer;
            
            const gainNode = this.context.createGain();
            gainNode.gain.value = this.volume;
            
            source.connect(gainNode);
            gainNode.connect(this.context.destination);
            source.start();
        }
    }

    // 生成简单音效（使用振荡器）
    generateSound(name: string, type: 'match' | 'combo' | 'select' | 'win' | 'fail'): void {
        if (!this.context) return;

        const osc = this.context.createOscillator();
        const gainNode = this.context.createGain();
        
        osc.connect(gainNode);
        gainNode.connect(this.context.destination);

        switch (type) {
            case 'match':
                // 清脆的匹配音
                osc.frequency.setValueAtTime(523.25, this.context.currentTime); // C5
                osc.frequency.exponentialRampToValueAtTime(1046.5, this.context.currentTime + 0.1);
                gainNode.gain.setValueAtTime(this.volume * 0.3, this.context.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.15);
                osc.start();
                osc.stop(this.context.currentTime + 0.15);
                break;

            case 'combo':
                // 上升的连击音
                osc.frequency.setValueAtTime(440, this.context.currentTime);
                osc.frequency.linearRampToValueAtTime(880, this.context.currentTime + 0.2);
                gainNode.gain.setValueAtTime(this.volume * 0.4, this.context.currentTime);
                gainNode.gain.linearRampToValueAtTime(0.01, this.context.currentTime + 0.2);
                osc.start();
                osc.stop(this.context.currentTime + 0.2);
                break;

            case 'select':
                // 短促的选择音
                osc.frequency.setValueAtTime(880, this.context.currentTime);
                gainNode.gain.setValueAtTime(this.volume * 0.2, this.context.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.context.currentTime + 0.05);
                osc.start();
                osc.stop(this.context.currentTime + 0.05);
                break;

            case 'win':
                // 胜利和弦
                this.playChord([523.25, 659.25, 783.99, 1046.50], 0.5);
                break;

            case 'fail':
                // 失败的下降音
                osc.frequency.setValueAtTime(440, this.context.currentTime);
                osc.frequency.exponentialRampToValueAtTime(220, this.context.currentTime + 0.5);
                gainNode.gain.setValueAtTime(this.volume * 0.3, this.context.currentTime);
                gainNode.gain.linearRampToValueAtTime(0.01, this.context.currentTime + 0.5);
                osc.start();
                osc.stop(this.context.currentTime + 0.5);
                break;
        }
    }

    // 播放和弦
    private playChord(frequencies: number[], duration: number): void {
        if (!this.context) return;

        frequencies.forEach((freq, index) => {
            setTimeout(() => {
                const osc = this.context!.createOscillator();
                const gainNode = this.context!.createGain();
                
                osc.connect(gainNode);
                gainNode.connect(this.context!.destination);
                
                osc.frequency.value = freq;
                gainNode.gain.setValueAtTime(this.volume * 0.2, this.context!.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, this.context!.currentTime + duration);
                
                osc.start();
                osc.stop(this.context!.currentTime + duration);
            }, index * 50);
        });
    }

    // 播放背景音乐（使用HTML5 Audio）
    playBGM(url: string): void {
        if (!this.enabled) return;

        if (this.bgm) {
            this.bgm.pause();
            this.bgm.currentTime = 0;
        }

        this.bgm = new Audio(url);
        this.bgm.loop = true;
        this.bgm.volume = this.volume * 0.5;
        this.bgm.play().catch(e => console.log('BGM play failed:', e));
    }

    // 停止背景音乐
    stopBGM(): void {
        if (this.bgm) {
            this.bgm.pause();
            this.bgm.currentTime = 0;
        }
    }

    // 暂停背景音乐
    pauseBGM(): void {
        if (this.bgm) {
            this.bgm.pause();
        }
    }

    // 恢复背景音乐
    resumeBGM(): void {
        if (this.bgm && this.enabled) {
            this.bgm.play().catch(e => console.log('BGM resume failed:', e));
        }
    }

    // 设置音量
    setVolume(volume: number): void {
        this.volume = Math.max(0, Math.min(1, volume));
        if (this.bgm) {
            this.bgm.volume = this.volume * 0.5;
        }
        this.saveSettings();
    }

    // 获取音量
    getVolume(): number {
        return this.volume;
    }

    // 开启/关闭音效
    toggle(): boolean {
        this.enabled = !this.enabled;
        if (!this.enabled) {
            this.stopBGM();
        }
        this.saveSettings();
        return this.enabled;
    }

    // 是否启用
    isEnabled(): boolean {
        return this.enabled;
    }

    // 保存设置
    private saveSettings(): void {
        localStorage.setItem('match3_audio', JSON.stringify({
            enabled: this.enabled,
            volume: this.volume
        }));
    }

    // 加载设置
    private loadSettings(): void {
        const saved = localStorage.getItem('match3_audio');
        if (saved) {
            const settings = JSON.parse(saved);
            this.enabled = settings.enabled ?? true;
            this.volume = settings.volume ?? 0.5;
        }
    }
}
