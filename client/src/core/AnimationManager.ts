/**
 * 动画管理器
 */

interface Particle {
    x: number;
    y: number;
    vx: number;
    vy: number;
    life: number;
    maxLife: number;
    color: string;
    size: number;
}

interface FloatingText {
    x: number;
    y: number;
    text: string;
    life: number;
    maxLife: number;
    color: string;
    scale: number;
}

interface Explosion {
    x: number;
    y: number;
    color: string;
    particles: Particle[];
    active: boolean;
}

export class AnimationManager {
    private explosions: Explosion[] = [];
    private floatingTexts: FloatingText[] = [];
    private comboEffects: any[] = [];

    constructor() {}

    addExplosion(x: number, y: number, color: string): void {
        const particles: Particle[] = [];
        const particleCount = 12;
        
        for (let i = 0; i < particleCount; i++) {
            const angle = (Math.PI * 2 * i) / particleCount + Math.random() * 0.5;
            const speed = 2 + Math.random() * 4;
            particles.push({
                x: x + 40,
                y: y + 40,
                vx: Math.cos(angle) * speed,
                vy: Math.sin(angle) * speed,
                life: 30 + Math.random() * 20,
                maxLife: 50,
                color: color,
                size: 4 + Math.random() * 4
            });
        }
        
        this.explosions.push({
            x, y, color, particles, active: true
        });
    }

    addFloatingText(x: number, y: number, text: string, color: string = '#fff'): void {
        this.floatingTexts.push({
            x, y, text,
            life: 0,
            maxLife: 60,
            color,
            scale: 1
        });
    }

    addComboEffect(combo: number, x: number, y: number): void {
        if (combo > 1) {
            this.comboEffects.push({
                combo,
                x,
                y,
                life: 0,
                maxLife: 90,
                scale: 0.5
            });
        }
        this.addFloatingText(x, y, `+${combo * 10}`, '#FFD700');
    }

    update(deltaTime: number): void {
        // 更新爆炸效果
        this.explosions = this.explosions.filter(exp => {
            exp.particles = exp.particles.filter(p => {
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.2; // 重力
                p.life--;
                return p.life > 0;
            });
            return exp.particles.length > 0;
        });
        
        // 更新浮动文字
        this.floatingTexts = this.floatingTexts.filter(text => {
            text.life++;
            text.y -= 1;
            text.scale = 1 + (text.life / text.maxLife) * 0.5;
            return text.life < text.maxLife;
        });
        
        // 更新连击效果
        this.comboEffects = this.comboEffects.filter(effect => {
            effect.life++;
            effect.scale = 0.5 + (effect.life / 30) * 1.5;
            if (effect.life > 30) {
                effect.scale = 2 - ((effect.life - 30) / 60) * 1;
            }
            return effect.life < effect.maxLife;
        });
    }

    render(ctx: CanvasRenderingContext2D): void {
        // 渲染爆炸粒子
        this.explosions.forEach(exp => {
            exp.particles.forEach(p => {
                const alpha = p.life / p.maxLife;
                ctx.globalAlpha = alpha;
                ctx.fillStyle = p.color;
                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fill();
            });
        });
        ctx.globalAlpha = 1;
        
        // 渲染浮动文字
        this.floatingTexts.forEach(text => {
            const alpha = 1 - (text.life / text.maxLife);
            ctx.globalAlpha = alpha;
            ctx.fillStyle = text.color;
            ctx.font = `bold ${24 * text.scale}px Arial`;
            ctx.textAlign = 'center';
            ctx.shadowColor = '#000';
            ctx.shadowBlur = 4;
            ctx.fillText(text.text, text.x, text.y);
            ctx.shadowBlur = 0;
        });
        ctx.globalAlpha = 1;
        
        // 渲染连击效果
        this.comboEffects.forEach(effect => {
            const alpha = effect.life < 30 ? 1 : 1 - ((effect.life - 30) / 60);
            ctx.globalAlpha = alpha;
            
            // 发光效果
            const gradient = ctx.createRadialGradient(
                effect.x, effect.y, 0,
                effect.x, effect.y, 100 * effect.scale
            );
            gradient.addColorStop(0, 'rgba(255, 215, 0, 0.5)');
            gradient.addColorStop(1, 'rgba(255, 215, 0, 0)');
            ctx.fillStyle = gradient;
            ctx.beginPath();
            ctx.arc(effect.x, effect.y, 100 * effect.scale, 0, Math.PI * 2);
            ctx.fill();
            
            // 文字
            ctx.fillStyle = '#FFD700';
            ctx.font = `bold ${48 * effect.scale}px Arial`;
            ctx.textAlign = 'center';
            ctx.strokeStyle = '#fff';
            ctx.lineWidth = 2;
            ctx.strokeText(`${effect.combo} COMBO!`, effect.x, effect.y);
            ctx.fillText(`${effect.combo} COMBO!`, effect.x, effect.y);
        });
        ctx.globalAlpha = 1;
    }

    clear(): void {
        this.explosions = [];
        this.floatingTexts = [];
        this.comboEffects = [];
    }
}
