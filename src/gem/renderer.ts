import { GemAudio } from './audio';
import { GemEngine } from './engine';
import { GEM_LEVELS } from './levels';
import { DROP_SPRITE, POWER_SPRITE, spriteBank } from './sprites';
import {
  GEM_HEX,
  POWER_LABEL,
  STORAGE_KEY_GEM_BEST,
  STORAGE_KEY_GEM_PROGRESS,
  type BlastEvent,
  type BoosterKind,
  type CellCoord,
  type CellPiece,
  type DropKind,
  type GemColor,
  type GemPower,
  type GemSettings,
  type GemSnapshot,
  type GemWave,
  type ScoutFlightEvent,
} from './types';

interface VisualPiece {
  id: number;
  piece: CellPiece;
  x: number;
  y: number;
  targetX: number;
  targetY: number;
  startX: number;
  startY: number;
  animElapsed: number;
  animDuration: number;
  scaleX: number;
  scaleY: number;
  squashTimer: number;
  alpha: number;
  dying: boolean;
  dieElapsed: number;
  spawnElapsed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  spin: number;
}

interface GoalOrb {
  sx: number;
  sy: number;
  tx: number;
  ty: number;
  cx: number;
  cy: number;
  color: string;
  elapsed: number;
  duration: number;
}

interface FlyingScout {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
  arcX: number;
  arcY: number;
  color: GemColor;
  payload: 'none' | 'row' | 'col' | 'bomb';
  elapsed: number;
  duration: number;
}

interface BeamFx {
  kind: BlastEvent['kind'];
  row: number;
  col: number;
  targets?: CellCoord[];
  color: string;
  elapsed: number;
  duration: number;
}

interface FloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  elapsed: number;
  duration: number;
}

export interface GemViewportCallbacks {
  onStateChange: (snapshot: GemSnapshot) => void;
  onFeedback: (message: string | null) => void;
  onBoosterUsed?: (kind: BoosterKind) => void;
}

function easeOutBack(t: number): number {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}

function easeInOutQuad(t: number): number {
  return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
}

function drawScoutSpinner(
  ctx: CanvasRenderingContext2D,
  r: number,
  color: GemColor,
  time: number,
  spinningFast = false,
) {
  if (spriteBank.hasSprites) {
    const pal = GEM_HEX[color];
    ctx.save();
    ctx.rotate(time * (spinningFast ? 14 : 2.6));
    const glow = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15);
    glow.addColorStop(0, `${pal.light}66`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
    ctx.fill();
    if (spriteBank.drawPowerup(ctx, POWER_SPRITE.scout, 0, 0, r * 2.25)) {
      ctx.restore();
      return;
    }
    ctx.restore();
  }

  const pal = GEM_HEX[color];
  ctx.save();
  ctx.rotate(time * (spinningFast ? 14 : 2.6));

  // Shadow
  ctx.fillStyle = 'rgba(0,0,0,0.32)';
  ctx.beginPath();
  ctx.arc(0, r * 0.1, r * 0.9, 0, Math.PI * 2);
  ctx.fill();

  // Four folded diamond kite blades (original harbor compass-spinner!)
  for (let i = 0; i < 4; i++) {
    ctx.save();
    ctx.rotate((Math.PI / 2) * i);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r * 0.34, -r * 0.52);
    ctx.lineTo(0, -r * 1.06);
    ctx.lineTo(-r * 0.34, -r * 0.52);
    ctx.closePath();
    ctx.fillStyle = i % 2 === 0 ? pal.base : pal.light;
    ctx.fill();
    ctx.lineWidth = Math.max(1.2, r * 0.06);
    ctx.strokeStyle = '#fff5cf';
    ctx.stroke();
    ctx.restore();
  }

  // Brass center pin
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.24, 0, Math.PI * 2);
  ctx.fillStyle = '#f3c651';
  ctx.fill();
  ctx.lineWidth = Math.max(1.2, r * 0.06);
  ctx.strokeStyle = '#734b09';
  ctx.stroke();
  ctx.restore();
}

function drawDropItem(ctx: CanvasRenderingContext2D, r: number, drop: DropKind, time: number) {
  ctx.save();
  ctx.translate(0, Math.sin(time * 4) * (r * 0.05));

  // Soft warm rescue halo behind keepsake
  const halo = ctx.createRadialGradient(0, 0, r * 0.15, 0, 0, r * 1.15);
  halo.addColorStop(0, 'rgba(255, 224, 122, 0.58)');
  halo.addColorStop(1, 'rgba(255, 224, 122, 0)');
  ctx.fillStyle = halo;
  ctx.beginPath();
  ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
  ctx.fill();

  if (spriteBank.drawPowerup(ctx, DROP_SPRITE[drop], 0, 0, r * 2.38)) {
    ctx.restore();
    return;
  }

  if (drop === 'lantern') {
    // Original coastal brass harbor lantern
    ctx.strokeStyle = '#d4a33b';
    ctx.lineWidth = Math.max(2, r * 0.1);
    ctx.beginPath();
    ctx.arc(0, -r * 0.65, r * 0.3, Math.PI, 0);
    ctx.stroke();

    // Base & cap
    ctx.fillStyle = '#475563';
    ctx.beginPath();
    ctx.roundRect(-r * 0.52, -r * 0.62, r * 1.04, r * 0.22, 4);
    ctx.roundRect(-r * 0.58, r * 0.54, r * 1.16, r * 0.26, 4);
    ctx.fill();

    // Glowing glass globe
    const glow = ctx.createRadialGradient(0, 0, r * 0.08, 0, 0, r * 0.6);
    glow.addColorStop(0, '#fffbe0');
    glow.addColorStop(0.55, '#ffd45a');
    glow.addColorStop(1, '#d98a18');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.roundRect(-r * 0.44, -r * 0.42, r * 0.88, r * 0.98, 8);
    ctx.fill();
    ctx.lineWidth = Math.max(1.5, r * 0.07);
    ctx.strokeStyle = '#6c4912';
    ctx.stroke();

    // Brass cage bars
    ctx.strokeStyle = '#533915';
    ctx.lineWidth = Math.max(1.2, r * 0.055);
    ctx.beginPath();
    ctx.moveTo(-r * 0.15, -r * 0.42);
    ctx.lineTo(-r * 0.15, r * 0.54);
    ctx.moveTo(r * 0.15, -r * 0.42);
    ctx.lineTo(r * 0.15, r * 0.54);
    ctx.stroke();
  } else {
    // Original brass-bound keepsake chest
    ctx.fillStyle = '#8b572d';
    ctx.strokeStyle = '#452811';
    ctx.lineWidth = Math.max(1.6, r * 0.08);
    ctx.beginPath();
    ctx.roundRect(-r * 0.84, -r * 0.52, r * 1.68, r * 1.12, 8);
    ctx.fill();
    ctx.stroke();

    // Curved lid highlight
    ctx.fillStyle = '#a86b38';
    ctx.beginPath();
    ctx.roundRect(-r * 0.82, -r * 0.56, r * 1.64, r * 0.52, [10, 10, 2, 2]);
    ctx.fill();

    // Brass straps
    ctx.fillStyle = '#ecc04c';
    ctx.fillRect(-r * 0.52, -r * 0.55, r * 0.2, r * 1.16);
    ctx.fillRect(r * 0.32, -r * 0.55, r * 0.2, r * 1.16);

    // Center clasp
    ctx.fillStyle = '#ffe585';
    ctx.strokeStyle = '#734a0a';
    ctx.lineWidth = Math.max(1.2, r * 0.06);
    ctx.beginPath();
    ctx.roundRect(-r * 0.22, -r * 0.18, r * 0.44, r * 0.38, 4);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

export function drawGem(
  ctx: CanvasRenderingContext2D,
  r: number,
  color: GemColor,
  power: GemPower | null,
  time: number,
) {
  if (power === 'prism') {
    if (spriteBank.hasSprites) {
      ctx.save();
      const pulse = 1 + Math.sin(time * 4.2) * 0.05;
      ctx.scale(pulse, pulse);
      const glow = ctx.createRadialGradient(0, 0, r * 0.12, 0, 0, r * 1.2);
      glow.addColorStop(0, 'rgba(255, 248, 210, 0.65)');
      glow.addColorStop(0.55, 'rgba(140, 224, 232, 0.25)');
      glow.addColorStop(1, 'rgba(139, 79, 217, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.rotate(time * 1.35);
      if (spriteBank.drawPowerup(ctx, POWER_SPRITE.prism, 0, 0, r * 2.38)) {
        ctx.restore();
        return;
      }
      ctx.restore();
    }
    const spin = time * 1.5;
    const grd = ctx.createRadialGradient(-r * 0.18, -r * 0.18, r * 0.08, 0, 0, r * 1.04);
    grd.addColorStop(0, '#ffffff');
    grd.addColorStop(0.4, '#ffe278');
    grd.addColorStop(0.72, '#6ec6ff');
    grd.addColorStop(1, '#583194');
    ctx.beginPath();
    for (let i = 0; i < 16; i++) {
      const ang = spin + (Math.PI / 8) * i;
      const dist = i % 2 === 0 ? r * 1.04 : r * 0.52;
      const px = Math.cos(ang) * dist;
      const py = Math.sin(ang) * dist;
      if (i === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    }
    ctx.closePath();
    ctx.fillStyle = grd;
    ctx.fill();
    ctx.lineWidth = Math.max(1.4, r * 0.075);
    ctx.strokeStyle = '#fff5cf';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.34, 0, Math.PI * 2);
    ctx.fillStyle = '#ffffff';
    ctx.fill();
    return;
  }

  if (power === 'scout') {
    drawScoutSpinner(ctx, r, color, time, false);
    return;
  }

  // Frosted sea-glass sprite rendering when atlas is ready
  if (spriteBank.hasSprites) {
    const pal = GEM_HEX[color];
    const sz = r * 2.38;
    if (power === 'bomb') {
      const pulse = 1 + Math.sin(time * 5.2) * 0.055;
      ctx.save();
      ctx.scale(pulse, pulse);
      const glow = ctx.createRadialGradient(0, 0, r * 0.18, 0, 0, r * 1.18);
      glow.addColorStop(0, `${pal.light}88`);
      glow.addColorStop(0.65, `${pal.base}44`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.18, 0, Math.PI * 2);
      ctx.fill();
      if (spriteBank.drawPowerup(ctx, POWER_SPRITE.bomb, 0, 0, sz)) {
        ctx.restore();
        return;
      }
      ctx.restore();
    } else if (power === 'row' || power === 'col') {
      ctx.save();
      const glow = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r * 1.15);
      glow.addColorStop(0, `${pal.light}99`);
      glow.addColorStop(0.65, `${pal.base}38`);
      glow.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(0, 0, r * 1.15, 0, Math.PI * 2);
      ctx.fill();
      if (spriteBank.drawPowerup(ctx, POWER_SPRITE[power], 0, 0, sz)) {
        ctx.restore();
        return;
      }
      ctx.restore();
    } else {
      if (spriteBank.drawPiece(ctx, spriteBank.getPieceSpriteName(color), 0, 0, sz)) {
        return;
      }
    }
  }

  // Comic beach & ocean pieces matching Stitch Sea Glass design system
  const s = r / 12.2;
  ctx.save();
  ctx.scale(s, s);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  if (color === 'ruby') {
    // Coral Starfish
    ctx.beginPath();
    ctx.moveTo(0, -13.5);
    ctx.lineTo(4, -5);
    ctx.lineTo(13, -4.2);
    ctx.lineTo(6, 2);
    ctx.lineTo(8.2, 11.5);
    ctx.lineTo(0, 6.5);
    ctx.lineTo(-8.2, 11.5);
    ctx.lineTo(-6, 2);
    ctx.lineTo(-13, -4.2);
    ctx.lineTo(-4, -5);
    ctx.closePath();
    ctx.fillStyle = '#D9383A';
    ctx.fill();
    ctx.strokeStyle = '#181C1A';
    ctx.lineWidth = 2.3;
    ctx.stroke();
    // Highlight
    ctx.beginPath();
    ctx.moveTo(0, -10);
    ctx.lineTo(2, -5);
    ctx.lineTo(-2.5, -4.5);
    ctx.closePath();
    ctx.fillStyle = 'rgba(255,137,125,0.72)';
    ctx.fill();
    // Cheerful eyes & smile
    ctx.fillStyle = '#181C1A';
    ctx.beginPath();
    ctx.arc(-2.3, -0.4, 1.25, 0, Math.PI * 2);
    ctx.arc(2.3, -0.4, 1.25, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-2.2, 2.5);
    ctx.quadraticCurveTo(0, 4.1, 2.2, 2.5);
    ctx.strokeStyle = '#181C1A';
    ctx.lineWidth = 1.35;
    ctx.stroke();
  } else if (color === 'topaz') {
    // Golden Scallop Shell
    ctx.beginPath();
    ctx.moveTo(0, -11.5);
    ctx.bezierCurveTo(-7.5, -11.5, -12.5, -5.5, -11.2, 3);
    ctx.lineTo(-5, 10);
    ctx.lineTo(5, 10);
    ctx.lineTo(11.2, 3);
    ctx.bezierCurveTo(12.5, -5.5, 7.5, -11.5, 0, -11.5);
    ctx.closePath();
    ctx.fillStyle = '#E5A01D';
    ctx.fill();
    ctx.strokeStyle = '#181C1A';
    ctx.lineWidth = 2.3;
    ctx.stroke();
    // Shell ribs
    ctx.strokeStyle = 'rgba(24,28,26,0.62)';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, 8.5);
    ctx.lineTo(0, -9);
    ctx.moveTo(-3.2, 8.5);
    ctx.lineTo(-6.2, -7);
    ctx.moveTo(3.2, 8.5);
    ctx.lineTo(6.2, -7);
    ctx.stroke();
    // Crest highlight
    ctx.strokeStyle = '#FFEEDA';
    ctx.lineWidth = 1.9;
    ctx.beginPath();
    ctx.moveTo(-7, -5);
    ctx.quadraticCurveTo(-2, -9, 3, -7.5);
    ctx.stroke();
    // Hinge base
    ctx.beginPath();
    ctx.roundRect(-5.5, 8, 11, 4, 1.8);
    ctx.fillStyle = '#FDBA45';
    ctx.fill();
    ctx.strokeStyle = '#181C1A';
    ctx.lineWidth = 2;
    ctx.stroke();
  } else if (color === 'amethyst') {
    // Amethyst Jellyfish tentacles
    const tent = () => {
      ctx.beginPath();
      ctx.moveTo(-5, 1);
      ctx.bezierCurveTo(-6.5, 5, -4, 8, -6.5, 11.5);
      ctx.moveTo(0, 1);
      ctx.bezierCurveTo(0, 5, -1.5, 8, 0, 12.5);
      ctx.moveTo(5, 1);
      ctx.bezierCurveTo(6.5, 5, 4, 8, 6.5, 11.5);
    };
    tent();
    ctx.strokeStyle = '#181C1A';
    ctx.lineWidth = 3.4;
    ctx.stroke();
    tent();
    ctx.strokeStyle = '#E0D0FF';
    ctx.lineWidth = 1.6;
    ctx.stroke();
    // Bell
    ctx.beginPath();
    ctx.moveTo(-10.5, 0.5);
    ctx.bezierCurveTo(-10.5, -7.5, -6.2, -11.5, 0, -11.5);
    ctx.bezierCurveTo(6.2, -11.5, 10.5, -7.5, 10.5, 0.5);
    ctx.bezierCurveTo(7, 2, 3, 0.5, 0, 2);
    ctx.bezierCurveTo(-3, 0.5, -7, 2, -10.5, 0.5);
    ctx.closePath();
    ctx.fillStyle = '#8B4FD9';
    ctx.fill();
    ctx.strokeStyle = '#181C1A';
    ctx.lineWidth = 2.3;
    ctx.stroke();
    // Highlight
    ctx.beginPath();
    ctx.ellipse(-3.5, -6.4, 3.2, 1.6, -0.2, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.52)';
    ctx.fill();
  } else if (color === 'sapphire') {
    // Sapphire Sea Glass Drop
    ctx.beginPath();
    ctx.moveTo(0, -12.5);
    ctx.bezierCurveTo(5.5, -6, 10.5, -1, 9.5, 5.5);
    ctx.bezierCurveTo(8.5, 10.5, 4.5, 12.5, 0, 12.5);
    ctx.bezierCurveTo(-4.5, 12.5, -8.5, 10.5, -9.5, 5.5);
    ctx.bezierCurveTo(-10.5, -1, -5.5, -6, 0, -12.5);
    ctx.closePath();
    ctx.fillStyle = '#2474D6';
    ctx.fill();
    ctx.strokeStyle = '#181C1A';
    ctx.lineWidth = 2.3;
    ctx.stroke();
    // Frost highlight arc
    ctx.beginPath();
    ctx.moveTo(-3.5, -3.5);
    ctx.bezierCurveTo(-5.5, 0, -5.5, 4.5, -3.5, 7);
    ctx.strokeStyle = '#8CE0E8';
    ctx.lineWidth = 2.3;
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(3, -2, 1.5, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    ctx.fill();
  } else {
    // Emerald Sand Dollar
    ctx.beginPath();
    ctx.arc(0, 0, 11.8, 0, Math.PI * 2);
    ctx.fillStyle = '#22A05B';
    ctx.fill();
    ctx.strokeStyle = '#181C1A';
    ctx.lineWidth = 2.3;
    ctx.stroke();
    // Inner 5-point sea star pattern
    ctx.beginPath();
    ctx.moveTo(0, -7.5);
    ctx.lineTo(1.8, -2.5);
    ctx.lineTo(7, -2.5);
    ctx.lineTo(2.8, 0.8);
    ctx.lineTo(4.4, 6);
    ctx.lineTo(0, 2.8);
    ctx.lineTo(-4.4, 6);
    ctx.lineTo(-2.8, 0.8);
    ctx.lineTo(-7, -2.5);
    ctx.lineTo(-1.8, -2.5);
    ctx.closePath();
    ctx.fillStyle = '#BBFFE3';
    ctx.fill();
    ctx.strokeStyle = '#181C1A';
    ctx.lineWidth = 1.45;
    ctx.stroke();
  }

  ctx.restore();

  if (power === 'row' || power === 'col') {
    ctx.save();
    if (power === 'col') ctx.rotate(Math.PI / 2);
    const pulse = 0.88 + Math.sin(time * 7) * 0.12;
    ctx.strokeStyle = `rgba(255,248,200,${pulse})`;
    ctx.fillStyle = '#fff5bd';
    ctx.lineWidth = Math.max(2, r * 0.14);
    ctx.beginPath();
    ctx.moveTo(-r * 0.65, 0);
    ctx.lineTo(r * 0.65, 0);
    ctx.stroke();
    for (const dir of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(dir * r * 0.96, 0);
      ctx.lineTo(dir * r * 0.5, -r * 0.3);
      ctx.lineTo(dir * r * 0.5, r * 0.3);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#181C1A';
      ctx.lineWidth = 1.1;
      ctx.stroke();
    }
    ctx.restore();
  } else if (power === 'bomb') {
    ctx.save();
    const rs = 0.92 + Math.sin(time * 8) * 0.08;
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.78 * rs, 0, Math.PI * 2);
    ctx.strokeStyle = '#FDBA45';
    ctx.lineWidth = Math.max(2.6, r * 0.15);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
    ctx.fillStyle = '#FFF6CF';
    ctx.fill();
    ctx.strokeStyle = '#181C1A';
    ctx.lineWidth = 1.2;
    ctx.stroke();
    ctx.restore();
  }
}

function drawCrate(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  cell: number,
  hp: number,
) {
  if (spriteBank.hasSprites) {
    const key = hp >= 2 ? 'crate_sturdy_2hp' : 'crate_cracked_1hp';
    if (spriteBank.drawPowerup(ctx, key, x + cell * 0.5, y + cell * 0.5, cell * 1.06)) {
      if (hp >= 2) {
        // Clear iron band + x2 durability badge so sturdy crates read instantly
        ctx.save();
        ctx.fillStyle = '#334155';
        ctx.strokeStyle = '#94A3B8';
        ctx.lineWidth = 1.4;
        ctx.beginPath();
        ctx.roundRect(x + cell * 0.14, y + cell * 0.44, cell * 0.72, cell * 0.12, 3);
        ctx.fill();
        ctx.stroke();

        const bx = x + cell * 0.76;
        const by = y + cell * 0.24;
        const br = Math.max(8, cell * 0.17);
        ctx.fillStyle = '#0F172A';
        ctx.strokeStyle = '#FDBA45';
        ctx.lineWidth = 1.8;
        ctx.beginPath();
        ctx.arc(bx, by, br, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#FFFFFF';
        ctx.font = `700 ${Math.max(10, Math.round(cell * 0.21))}px "JetBrains Mono", monospace`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('2', bx, by + 0.5);
        ctx.restore();
      }
      return;
    }
  }
  const pad = cell * 0.06;
  const s = cell - pad * 2;
  ctx.save();
  ctx.translate(x + pad, y + pad);

  // Drop shadow
  ctx.fillStyle = 'rgba(0,0,0,0.34)';
  ctx.beginPath();
  ctx.roundRect(0, cell * 0.06, s, s, 6);
  ctx.fill();

  // Base wood fill
  ctx.fillStyle = hp >= 2 ? '#b87f47' : '#9c6a3c';
  ctx.strokeStyle = '#4e2e14';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(0, 0, s, s, 6);
  ctx.fill();
  ctx.stroke();

  // Inner plank recess
  const inset = s * 0.14;
  ctx.fillStyle = hp >= 2 ? '#cc945b' : '#b27d4a';
  ctx.fillRect(inset, inset, s - inset * 2, s - inset * 2);
  ctx.strokeStyle = '#6c421e';
  ctx.lineWidth = 1.6;
  ctx.strokeRect(inset, inset, s - inset * 2, s - inset * 2);

  // Diagonal cross brace
  ctx.strokeStyle = hp >= 2 ? '#7b4d23' : '#5e3716';
  ctx.lineWidth = Math.max(3, s * 0.1);
  ctx.beginPath();
  ctx.moveTo(inset, inset);
  ctx.lineTo(s - inset, s - inset);
  if (hp >= 2) {
    ctx.moveTo(s - inset, inset);
    ctx.lineTo(inset, s - inset);
  }
  ctx.stroke();

  // Brass corner rivets on sturdy 2-HP crates
  if (hp >= 2) {
    ctx.fillStyle = '#e7be57';
    for (const rx of [inset * 0.55, s - inset * 0.55]) {
      for (const ry of [inset * 0.55, s - inset * 0.55]) {
        ctx.beginPath();
        ctx.arc(rx, ry, Math.max(2, s * 0.045), 0, Math.PI * 2);
        ctx.fill();
      }
    }
  } else {
    // Bold dark fracture crack so 1-HP left is readable instantly!
    ctx.strokeStyle = '#2d190b';
    ctx.lineWidth = Math.max(2.2, s * 0.06);
    ctx.beginPath();
    ctx.moveTo(s * 0.34, s * 0.08);
    ctx.lineTo(s * 0.52, s * 0.4);
    ctx.lineTo(s * 0.38, s * 0.62);
    ctx.lineTo(s * 0.66, s * 0.92);
    ctx.stroke();
  }

  ctx.restore();
}

export class GemViewport {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private engine = new GemEngine();
  private audio = new GemAudio();
  private callbacks: GemViewportCallbacks;
  private settings: GemSettings;

  private visuals = new Map<number, VisualPiece>();
  private dyingVisuals: VisualPiece[] = [];
  private crateDisplayHp = new Map<string, number>();
  private crateShake = new Map<string, number>();
  private plateDisplayHp = new Map<string, number>();
  private particles: Particle[] = [];
  private goalOrbs: GoalOrb[] = [];
  private flyingScouts: FlyingScout[] = [];
  private beams: BeamFx[] = [];
  private floats: FloatingText[] = [];

  private boardRect = { x: 0, y: 0, width: 360, height: 640, cell: 40 };
  private dpr = 1;
  private bestScore = 0;
  private completedLevels: number[] = [];

  private selected: CellCoord | null = null;
  private hoverCell: CellCoord | null = null;
  private dragCell: CellCoord | null = null;
  private dragStart = { x: 0, y: 0 };
  private dragOffset = { x: 0, y: 0 };
  private isDragging = false;
  private armedBooster: BoosterKind | null = null;

  private busy = false;
  private waveQueue: GemWave[] = [];
  private waveTimer = 0;
  private hitstopTimer = 0;
  private pendingShuffled = false;
  private pendingWon = false;
  private activeSwap: {
    idA: number;
    idB: number;
    from: CellCoord;
    to: CellCoord;
    elapsed: number;
    duration: number;
    revert: boolean;
    onDone: () => void;
  } | null = null;

  private hintPair: [CellCoord, CellCoord] | null = null;
  private idleTime = 0;
  private shakeTimer = 0;
  private shakeAmp = 0;
  private feedbackTimer = 0;
  private clockTime = 0;
  private lastNow = 0;
  private rafId = 0;
  private disposed = false;

  private resizeObserver: ResizeObserver | null = null;
  private onResizeBound: () => void;
  private onPointerDownBound: (e: PointerEvent) => void;
  private onPointerMoveBound: (e: PointerEvent) => void;
  private onPointerUpBound: (e: PointerEvent) => void;

  constructor(
    canvas: HTMLCanvasElement,
    settings: GemSettings,
    callbacks: GemViewportCallbacks,
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Could not acquire 2D canvas context');
    this.ctx = context;
    this.settings = { ...settings };
    this.callbacks = callbacks;
    this.audio.setEnabled(this.settings.soundEnabled);

    try {
      const savedBest = Number(localStorage.getItem(STORAGE_KEY_GEM_BEST) || '0');
      if (Number.isFinite(savedBest) && savedBest > 0) this.bestScore = savedBest;
      const rawProg = localStorage.getItem(STORAGE_KEY_GEM_PROGRESS);
      if (rawProg) {
        const parsed = JSON.parse(rawProg) as number[];
        if (Array.isArray(parsed)) this.completedLevels = parsed;
      }
    } catch {
      // Ignore storage errors
    }

    this.onResizeBound = () => this.handleResize();
    this.onPointerDownBound = (e) => this.handlePointerDown(e);
    this.onPointerMoveBound = (e) => this.handlePointerMove(e);
    this.onPointerUpBound = (e) => this.handlePointerUp(e);

    window.addEventListener('resize', this.onResizeBound);
    if (typeof ResizeObserver !== 'undefined') {
      this.resizeObserver = new ResizeObserver(() => this.handleResize());
      if (canvas.parentElement) this.resizeObserver.observe(canvas.parentElement);
    }
    canvas.addEventListener('pointerdown', this.onPointerDownBound);
    window.addEventListener('pointermove', this.onPointerMoveBound);
    window.addEventListener('pointerup', this.onPointerUpBound);
    window.addEventListener('pointercancel', this.onPointerUpBound);

    this.syncBoardExact();
    this.handleResize();
    this.emitState();
  }

  start() {
    spriteBank.setTheme(this.engine.getLevel().theme ?? 'core');
    void spriteBank.ensureLoaded();
    this.lastNow = performance.now();
    const loop = (now: number) => {
      if (this.disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastNow) / 1000));
      this.lastNow = now;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(loop);
    };
    this.rafId = requestAnimationFrame(loop);
  }

  updateSettings(next: GemSettings) {
    this.settings = { ...next };
    this.audio.setEnabled(this.settings.soundEnabled);
  }

  isBusy(): boolean {
    return this.busy;
  }

  loadLevel(index: number) {
    this.engine.loadLevel(index);
    spriteBank.setTheme(this.engine.getLevel().theme ?? 'core');
    this.clearTransient();
    this.handleResize();
    this.syncBoardExact();
    this.emitState();
    if ((this.engine.getLevel().tideEvery ?? 0) > 0) {
      this.postFeedback("Rising Tide: underwater pieces can't swap — match at the foam line!", 3.6);
    } else {
      this.callbacks.onFeedback(null);
    }
  }

  loadCustomLevel(level: import('./types').LevelDef, seed: number) {
    this.engine.loadCustomLevel(level, seed);
    spriteBank.setTheme(level.theme ?? 'core');
    this.clearTransient();
    this.handleResize();
    this.syncBoardExact();
    this.emitState();
    if ((level.tideEvery ?? 0) > 0) {
      this.postFeedback("Daily Tide: underwater pieces can't swap — match at the foam line!", 3.6);
    } else {
      this.callbacks.onFeedback(null);
    }
  }

  restart() {
    this.engine.reset();
    this.clearTransient();
    this.syncBoardExact();
    this.emitState();
    this.postFeedback('Board reset', 1.3);
  }

  undo() {
    if (this.busy) return;
    if (!this.engine.undo()) return;
    this.clearTransient();
    this.syncBoardExact();
    this.audio.playSwap();
    this.emitState();
    this.postFeedback('Undid last move', 1.3);
  }

  triggerHint() {
    if (this.busy || this.engine.isWon()) return;
    const hint = this.engine.findBestHint();
    if (!hint) return;
    this.hintPair = [hint.from, hint.to];
    this.idleTime = 3.2;
    this.postFeedback('Try swapping the glowing pair', 2.0);
  }

  setArmedBooster(kind: BoosterKind | null) {
    this.armedBooster = kind;
    this.selected = null;
    if (kind === 'whirl') {
      this.armedBooster = null;
      this.fireBooster('whirl');
      return;
    }
    if (kind) {
      const label =
        kind === 'oar'
          ? 'Tap any tile to clear'
          : kind === 'wave'
            ? 'Tap any row to sweep'
            : 'Tap any tile for a 3×3 burst';
      this.postFeedback(label, 2.4);
    }
  }

  addBonusMovesAndBomb(extraMoves = 5) {
    const coord = this.engine.addBonusMovesAndBomb(extraMoves);
    this.syncBoardExact();
    if (coord) {
      this.spawnBurst(coord.col, coord.row, '#FDBA45', 18);
    }
    this.audio.playPowerSpawn();
    this.emitState();
    this.postFeedback(`+${extraMoves} moves + Pearl Bomb!`, 2.2);
  }

  private fireBooster(kind: BoosterKind, target?: CellCoord) {
    if (this.busy || this.engine.isWon()) return;
    const res = this.engine.applyBooster(kind, target);
    if (!res.valid) return;
    this.armedBooster = null;
    this.callbacks.onBoosterUsed?.(kind);
    if (kind === 'whirl') {
      this.syncBoardExact();
      this.audio.playScoutLaunch();
      this.emitState();
      this.postFeedback('Tide Whirl reshuffled!', 1.6);
      return;
    }
    this.busy = true;
    this.waveQueue = res.waves;
    this.pendingShuffled = res.shuffled;
    this.pendingWon = res.won;
    this.waveTimer = 0;
  }

  private clearTransient() {
    this.dyingVisuals = [];
    this.particles = [];
    this.goalOrbs = [];
    this.flyingScouts = [];
    this.beams = [];
    this.floats = [];
    this.crateShake.clear();
    this.waveQueue = [];
    this.waveTimer = 0;
    this.activeSwap = null;
    this.selected = null;
    this.dragCell = null;
    this.isDragging = false;
    this.dragOffset = { x: 0, y: 0 };
    this.hintPair = null;
    this.idleTime = 0;
    this.busy = false;
    this.pendingShuffled = false;
    this.pendingWon = false;
  }

  private syncBoardExact() {
    this.visuals.clear();
    this.crateDisplayHp.clear();
    this.plateDisplayHp.clear();
    const grid = this.engine.getGrid();
    for (let r = 0; r < this.engine.rows; r++) {
      for (let c = 0; c < this.engine.cols; c++) {
        const cell = grid[r][c];
        if (cell.crateHp > 0) this.crateDisplayHp.set(`${r},${c}`, cell.crateHp);
        if (cell.plateHp > 0) this.plateDisplayHp.set(`${r},${c}`, cell.plateHp);
        if (cell.piece) {
          this.visuals.set(cell.piece.id, {
            id: cell.piece.id,
            piece: { ...cell.piece },
            x: c,
            y: r,
            targetX: c,
            targetY: r,
            startX: c,
            startY: r,
            animElapsed: 1,
            animDuration: 0.1,
            scaleX: 1,
            scaleY: 1,
            squashTimer: 0,
            alpha: 1,
            dying: false,
            dieElapsed: 0,
            spawnElapsed: 1,
          });
        }
      }
    }
  }

  private emitState() {
    const score = this.engine.getScore();
    if (score > this.bestScore) {
      this.bestScore = score;
      try {
        localStorage.setItem(STORAGE_KEY_GEM_BEST, String(this.bestScore));
      } catch {
        // Ignore storage errors
      }
    }
    const won = this.engine.isWon();
    if (won) {
      const id = this.engine.getLevel().id;
      if (!this.completedLevels.includes(id)) {
        this.completedLevels = [...this.completedLevels, id];
        try {
          localStorage.setItem(STORAGE_KEY_GEM_PROGRESS, JSON.stringify(this.completedLevels));
        } catch {
          // Ignore storage errors
        }
      }
    }
    this.callbacks.onStateChange({
      levelIndex: this.engine.getLevelIndex(),
      levelTitle: this.engine.getLevel().title,
      levelSubtitle: this.engine.getLevel().subtitle,
      score,
      bestScore: this.bestScore,
      moves: this.engine.getMoves(),
      movesRemaining: this.engine.getMovesRemaining(),
      movesLimit: this.engine.getMovesLimit(),
      maxCombo: this.engine.getMaxCombo(),
      undoDepth: this.engine.getUndoDepth(),
      goals: this.engine.getGoals(),
      won,
      completedLevels: this.completedLevels,
      tideHeight: this.engine.getTideHeight(),
      tideCountdown: this.engine.getTideCountdown(),
      isDaily: this.engine.isDailyLevel(),
    });
  }

  private postFeedback(msg: string, seconds = 1.6) {
    this.callbacks.onFeedback(msg);
    this.feedbackTimer = seconds;
  }

  private handleResize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const w = Math.max(1, parent.clientWidth);
    const h = Math.max(1, parent.clientHeight);
    this.dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.canvas.width = Math.round(w * this.dpr);
    this.canvas.height = Math.round(h * this.dpr);
    this.canvas.style.width = `${w}px`;
    this.canvas.style.height = `${h}px`;

    const cols = this.engine.cols;
    const rows = this.engine.rows;
    const frameAllowance = 18;
    const availW = Math.max(180, w - 10 - frameAllowance);
    const availH = Math.max(240, h - 8 - frameAllowance);
    const cell = Math.max(24, Math.floor(Math.min(availW / cols, availH / rows, 64)));
    const boardW = cell * cols;
    const boardH = cell * rows;
    const x = Math.round((w - boardW) / 2);
    const y = Math.round((h - boardH) / 2);
    this.boardRect = { x, y, width: boardW, height: boardH, cell };
  }

  private pointToCell(clientX: number, clientY: number): CellCoord | null {
    const rect = this.canvas.getBoundingClientRect();
    const px = clientX - rect.left;
    const py = clientY - rect.top;
    const col = Math.floor((px - this.boardRect.x) / this.boardRect.cell);
    const row = Math.floor((py - this.boardRect.y) / this.boardRect.cell);
    if (!this.engine.inBounds(row, col)) return null;
    return { row, col };
  }

  private handlePointerDown(e: PointerEvent) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if (this.busy || this.engine.isWon()) return;
    e.preventDefault();
    try {
      this.canvas.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic events
    }

    const coord = this.pointToCell(e.clientX, e.clientY);
    if (!coord) {
      this.selected = null;
      return;
    }

    if (this.armedBooster) {
      this.fireBooster(this.armedBooster, coord);
      return;
    }

    const cell = this.engine.getGrid()[coord.row][coord.col];
    if (cell.crateHp > 0) {
      this.selected = null;
      this.audio.playInvalid();
      this.postFeedback('Match gems next to crates to crack them', 1.6);
      return;
    }
    if (!cell.piece) {
      this.selected = null;
      return;
    }

    this.idleTime = 0;
    this.hintPair = null;
    this.dragCell = coord;
    this.dragStart = { x: e.clientX, y: e.clientY };
    this.dragOffset = { x: 0, y: 0 };
    this.isDragging = true;

    if (this.selected) {
      const dr = Math.abs(this.selected.row - coord.row);
      const dc = Math.abs(this.selected.col - coord.col);
      if (dr + dc === 1) {
        const from = this.selected;
        this.isDragging = false;
        this.dragCell = null;
        this.dragOffset = { x: 0, y: 0 };
        this.trySwap(from, coord);
        return;
      }
      if (dr === 0 && dc === 0 && cell.piece.kind === 'gem' && cell.piece.power) {
        this.isDragging = false;
        this.dragCell = null;
        this.selected = null;
        this.tryActivatePower(coord);
        return;
      }
    }

    this.selected = coord;
    this.audio.playSelect();
  }

  private handlePointerMove(e: PointerEvent) {
    const coord = this.pointToCell(e.clientX, e.clientY);
    this.hoverCell = coord;

    if (!this.isDragging || !this.dragCell) {
      const hc = coord ? this.engine.getGrid()[coord.row]?.[coord.col] : null;
      this.canvas.style.cursor =
        hc && hc.crateHp === 0 && hc.piece && !this.busy ? 'grab' : 'default';
      return;
    }

    if (e.pointerType === 'mouse' && e.buttons === 0) {
      this.handlePointerUp(e);
      return;
    }

    this.canvas.style.cursor = 'grabbing';
    const dx = e.clientX - this.dragStart.x;
    const dy = e.clientY - this.dragStart.y;
    const maxShift = this.boardRect.cell * 0.44;
    this.dragOffset = {
      x: Math.max(-maxShift, Math.min(maxShift, dx)),
      y: Math.max(-maxShift, Math.min(maxShift, dy)),
    };

    const threshold = Math.max(14, this.boardRect.cell * 0.24);
    const crossedAdj =
      coord !== null &&
      Math.abs(coord.row - this.dragCell.row) + Math.abs(coord.col - this.dragCell.col) === 1;

    if (crossedAdj || Math.hypot(dx, dy) >= threshold) {
      let toRow = this.dragCell.row;
      let toCol = this.dragCell.col;
      if (crossedAdj && coord) {
        toRow = coord.row;
        toCol = coord.col;
      } else if (Math.abs(dx) > Math.abs(dy)) {
        toCol += dx > 0 ? 1 : -1;
      } else {
        toRow += dy > 0 ? 1 : -1;
      }
      const from = this.dragCell;
      this.isDragging = false;
      this.dragCell = null;
      this.dragOffset = { x: 0, y: 0 };
      this.canvas.style.cursor = 'grab';
      try {
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
      if (this.engine.inBounds(toRow, toCol)) {
        this.trySwap(from, { row: toRow, col: toCol });
      }
    }
  }

  private handlePointerUp(e?: PointerEvent) {
    if (e) {
      try {
        if (this.canvas.hasPointerCapture(e.pointerId)) {
          this.canvas.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore release errors
      }
    }
    this.isDragging = false;
    this.dragCell = null;
    this.dragOffset = { x: 0, y: 0 };
    this.canvas.style.cursor = 'grab';
  }

  private trySwap(from: CellCoord, to: CellCoord) {
    if (this.busy || this.engine.isWon()) return;
    const grid = this.engine.getGrid();
    const cellA = grid[from.row]?.[from.col];
    const cellB = grid[to.row]?.[to.col];
    if (!cellA || !cellB) return;
    if (cellA.crateHp > 0 || cellB.crateHp > 0) {
      this.audio.playInvalid();
      this.postFeedback('Match gems next to crates to crack them', 1.6);
      return;
    }
    if ((cellA.barnacleHp ?? 0) > 0 || (cellB.barnacleHp ?? 0) > 0) {
      this.audio.playInvalid();
      this.postFeedback('Barnacle-locked! Match through it to snap the net', 1.8);
      return;
    }
    if (!cellA.piece || !cellB.piece) return;

    this.selected = null;
    this.hintPair = null;
    this.idleTime = 0;

    const idA = cellA.piece.id;
    const idB = cellB.piece.id;
    const result = this.engine.attemptSwap(from, to);
    this.busy = true;

    if (!result.valid) {
      this.audio.playInvalid();
      if (this.engine.isSubmerged(from.row) || this.engine.isSubmerged(to.row)) {
        this.postFeedback('That piece is underwater — match beside it from above!', 2.2);
      } else {
        this.postFeedback('No match there — swap 3 in a row or a 2×2 square', 1.5);
      }
      this.activeSwap = {
        idA,
        idB,
        from,
        to,
        elapsed: 0,
        duration: 0.22,
        revert: true,
        onDone: () => {
          this.busy = false;
        },
      };
      return;
    }

    this.audio.playSwap();
    this.activeSwap = {
      idA,
      idB,
      from,
      to,
      elapsed: 0,
      duration: 0.11,
      revert: false,
      onDone: () => {
        const va = this.visuals.get(idA);
        const vb = this.visuals.get(idB);
        if (va) {
          va.x = va.targetX = to.col;
          va.y = va.targetY = to.row;
        }
        if (vb) {
          vb.x = vb.targetX = from.col;
          vb.y = vb.targetY = from.row;
        }
        this.waveQueue = result.waves;
        this.pendingShuffled = result.shuffled;
        this.pendingWon = result.won;
        this.waveTimer = 0;
      },
    };
  }

  private tryActivatePower(coord: CellCoord) {
    if (this.busy || this.engine.isWon()) return;
    const res = this.engine.activatePower(coord);
    if (!res.valid) return;
    this.busy = true;
    this.waveQueue = res.waves;
    this.pendingShuffled = res.shuffled;
    this.pendingWon = res.won;
    this.waveTimer = 0;
  }

  private spawnBurst(col: number, row: number, color: string, count = 8) {
    const cx = this.boardRect.x + (col + 0.5) * this.boardRect.cell;
    const cy = this.boardRect.y + (row + 0.5) * this.boardRect.cell;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 75 + Math.random() * 200;
      this.particles.push({
        x: cx,
        y: cy,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 70,
        size: 3 + Math.random() * 5,
        color,
        life: 0,
        maxLife: 0.36 + Math.random() * 0.28,
        spin: (Math.random() - 0.5) * 14,
      });
    }
  }

  private spawnGoalOrb(col: number, row: number, color: string) {
    const sx = this.boardRect.x + (col + 0.5) * this.boardRect.cell;
    const sy = this.boardRect.y + (row + 0.5) * this.boardRect.cell;
    const tx = this.boardRect.x + this.boardRect.width * 0.5;
    const ty = 34;
    this.goalOrbs.push({
      sx,
      sy,
      tx,
      ty,
      cx: (sx + tx) * 0.5 + (Math.random() - 0.5) * 90,
      cy: Math.min(sy, ty) - 40,
      color,
      elapsed: 0,
      duration: 0.44,
    });
  }

  private triggerShake(amp: number, duration = 0.22) {
    if (!this.settings.shakeEnabled) return;
    if (
      typeof window !== 'undefined' &&
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }
    this.shakeAmp = Math.max(this.shakeAmp, amp);
    this.shakeTimer = Math.max(this.shakeTimer, duration);
  }

  private addScoutFlight(ev: ScoutFlightEvent) {
    this.audio.playScoutLaunch();
    const sx = this.boardRect.x + (ev.fromCol + 0.5) * this.boardRect.cell;
    const sy = this.boardRect.y + (ev.fromRow + 0.5) * this.boardRect.cell;
    const tx = this.boardRect.x + (ev.toCol + 0.5) * this.boardRect.cell;
    const ty = this.boardRect.y + (ev.toRow + 0.5) * this.boardRect.cell;
    const midX = (sx + tx) * 0.5;
    const midY = (sy + ty) * 0.5;
    const side = Math.random() < 0.5 ? -1 : 1;
    this.flyingScouts.push({
      fromX: sx,
      fromY: sy,
      toX: tx,
      toY: ty,
      arcX: midX + side * 68,
      arcY: midY - 76,
      color: ev.color,
      payload: ev.payload,
      elapsed: 0,
      duration: 0.42,
    });
  }

  private playNextWave(wave: GemWave): number {
    let extraWait = 0;

    if (wave.scouts.length > 0) {
      for (const s of wave.scouts) this.addScoutFlight(s);
      extraWait = 0.22;
    }

    if (wave.blasts.length > 0) {
      const heavy = wave.blasts.some(
        (b) =>
          b.kind === 'megacross' ||
          b.kind === 'superbomb' ||
          b.kind === 'sweep' ||
          b.kind === 'prism',
      );
      this.audio.playBlast(heavy);
      this.triggerShake(heavy ? 9 : 5, heavy ? 0.3 : 0.22);
      if (heavy) this.hitstopTimer = Math.max(this.hitstopTimer, 0.075);
      for (const b of wave.blasts) {
        this.beams.push({
          kind: b.kind,
          row: b.row,
          col: b.col,
          targets: b.targets,
          color: b.targetColor ? GEM_HEX[b.targetColor].light : '#ffe680',
          elapsed: 0,
          duration: b.kind === 'prism' || b.kind === 'sweep' ? 0.38 : 0.28,
        });
      }
    } else if (wave.cleared.length > 0) {
      this.audio.playMatch(wave.combo, wave.cleared.length);
      if (wave.combo >= 3) this.hitstopTimer = Math.max(this.hitstopTimer, 0.06);
    }

    if (wave.cratesDamaged.length > 0) {
      this.audio.playCrateCrack();
      for (const cd of wave.cratesDamaged) {
        const key = `${cd.row},${cd.col}`;
        if (cd.remainingHp <= 0) {
          this.crateDisplayHp.delete(key);
          this.spawnBurst(cd.col, cd.row, '#c99357', 14);
          this.spawnGoalOrb(cd.col, cd.row, '#d19752');
        } else {
          this.crateDisplayHp.set(key, cd.remainingHp);
          this.crateShake.set(key, 0.22);
          this.spawnBurst(cd.col, cd.row, '#b87f47', 6);
        }
      }
    }

    if (wave.platesCleared.length > 0) {
      this.audio.playPlatePolish();
      for (const pl of wave.platesCleared) {
        this.plateDisplayHp.delete(`${pl.row},${pl.col}`);
        this.spawnBurst(pl.col, pl.row, '#8be4e8', 8);
        this.spawnGoalOrb(pl.col, pl.row, '#5fd2db');
      }
    }

    if (wave.rescued.length > 0) {
      this.audio.playRescue();
      this.triggerShake(6, 0.24);
      for (const res of wave.rescued) {
        const v = this.visuals.get(res.id);
        if (v) {
          this.visuals.delete(res.id);
          v.dying = true;
          v.dieElapsed = 0;
          this.dyingVisuals.push(v);
        }
        this.spawnBurst(res.col, res.row, '#ffe078', 18);
        this.spawnGoalOrb(res.col, res.row, '#ffd257');
        this.postFeedback(res.drop === 'lantern' ? 'Lantern rescued!' : 'Chest rescued!', 2.0);
      }
    }

    if (wave.spawned.length > 0) {
      this.audio.playPowerSpawn();
      this.postFeedback(`Earned ${POWER_LABEL[wave.spawned[0].power]}!`, 1.7);
    } else if (wave.combo >= 2 && wave.rescued.length === 0) {
      this.postFeedback(`${wave.combo}x Combo!`, 1.4);
    }

    const goalKinds = new Set(this.engine.getLevel().goals.map((g) => g.kind));
    let avgCol = 0;
    let avgRow = 0;
    let counted = 0;
    for (const cl of wave.cleared) {
      if (cl.color === 'crate') continue;
      avgCol += cl.col;
      avgRow += cl.row;
      counted++;
      const v = this.visuals.get(cl.id);
      if (v) {
        this.visuals.delete(cl.id);
        v.dying = true;
        v.dieElapsed = 0;
        this.dyingVisuals.push(v);
      }
      if (cl.color !== 'lantern' && cl.color !== 'treasure' && cl.color !== 'bottle') {
        this.spawnBurst(cl.col, cl.row, GEM_HEX[cl.color].light, 7);
        if (goalKinds.has(cl.color)) {
          this.spawnGoalOrb(cl.col, cl.row, GEM_HEX[cl.color].rim);
        }
      }
    }

    if (counted > 0) {
      avgCol /= counted;
      avgRow /= counted;
      this.floats.push({
        x: this.boardRect.x + (avgCol + 0.5) * this.boardRect.cell,
        y: this.boardRect.y + (avgRow + 0.5) * this.boardRect.cell,
        text: wave.combo >= 2 ? `+${wave.points} (${wave.combo}x)` : `+${wave.points}`,
        color: wave.combo >= 2 ? '#ffe47a' : '#ffffff',
        elapsed: 0,
        duration: 0.72,
      });
    }

    for (const sp of wave.spawned) {
      this.visuals.set(sp.id, {
        id: sp.id,
        piece: { id: sp.id, kind: 'gem', color: sp.color, power: sp.power },
        x: sp.col,
        y: sp.row,
        targetX: sp.col,
        targetY: sp.row,
        startX: sp.col,
        startY: sp.row,
        animElapsed: 1,
        animDuration: 0.1,
        scaleX: 0.2,
        scaleY: 0.2,
        squashTimer: 0,
        alpha: 1,
        dying: false,
        dieElapsed: 0,
        spawnElapsed: 0,
      });
      this.spawnBurst(sp.col, sp.row, '#ffe680', 12);
    }

    let maxDur = 0.17;
    for (const f of wave.falls) {
      let v = this.visuals.get(f.id);
      if (!v) {
        v = {
          id: f.id,
          piece: f.piece,
          x: f.fromCol,
          y: f.fromRow,
          targetX: f.toCol,
          targetY: f.toRow,
          startX: f.fromCol,
          startY: f.fromRow,
          animElapsed: 0,
          animDuration: 0.2,
          scaleX: 1,
          scaleY: 1,
          squashTimer: 0,
          alpha: 1,
          dying: false,
          dieElapsed: 0,
          spawnElapsed: 1,
        };
        this.visuals.set(f.id, v);
      } else {
        v.startX = f.fromCol;
        v.startY = f.fromRow;
        v.x = f.fromCol;
        v.y = f.fromRow;
        v.targetX = f.toCol;
        v.targetY = f.toRow;
        v.animElapsed = 0;
      }
      const dist = Math.hypot(f.toCol - f.fromCol, f.toRow - f.fromRow);
      v.animDuration = Math.min(0.35, 0.13 + dist * 0.036);
      if (v.animDuration > maxDur) maxDur = v.animDuration;
    }

    this.emitState();
    return maxDur + 0.07 + extraWait;
  }

  private update(dt: number) {
    this.clockTime += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      return;
    }

    if (this.feedbackTimer > 0) {
      this.feedbackTimer -= dt;
      if (this.feedbackTimer <= 0) this.callbacks.onFeedback(null);
    }

    if (this.shakeTimer > 0) {
      this.shakeTimer = Math.max(0, this.shakeTimer - dt);
      if (this.shakeTimer === 0) this.shakeAmp = 0;
    }

    this.crateShake.forEach((timer, key) => {
      const next = timer - dt;
      if (next <= 0) this.crateShake.delete(key);
      else this.crateShake.set(key, next);
    });

    if (this.activeSwap) {
      const s = this.activeSwap;
      s.elapsed += dt;
      const raw = Math.min(1, s.elapsed / s.duration);
      const t = s.revert ? Math.sin(raw * Math.PI) * 0.42 : easeInOutQuad(raw);
      const va = this.visuals.get(s.idA);
      const vb = this.visuals.get(s.idB);
      if (va) {
        va.x = s.from.col + (s.to.col - s.from.col) * t;
        va.y = s.from.row + (s.to.row - s.from.row) * t;
      }
      if (vb) {
        vb.x = s.to.col + (s.from.col - s.to.col) * t;
        vb.y = s.to.row + (s.from.row - s.to.row) * t;
      }
      if (raw >= 1) {
        const done = s.onDone;
        this.activeSwap = null;
        done();
      }
    }

    if (this.waveTimer > 0) {
      this.waveTimer -= dt;
    } else if (!this.activeSwap && this.waveQueue.length > 0) {
      const next = this.waveQueue.shift()!;
      this.waveTimer = this.playNextWave(next);
    } else if (!this.activeSwap && this.waveQueue.length === 0 && this.busy) {
      this.syncBoardExact();
      if (this.pendingShuffled) this.postFeedback('No matches left — shuffled!', 1.9);
      if (this.pendingWon) this.audio.playRescue();
      this.pendingShuffled = false;
      this.pendingWon = false;
      this.busy = false;
      this.emitState();
    }

    this.visuals.forEach((v) => {
      if (v.animElapsed < v.animDuration) {
        v.animElapsed = Math.min(v.animDuration, v.animElapsed + dt);
        const raw = v.animElapsed / v.animDuration;
        const ease = raw * raw;
        v.x = v.startX + (v.targetX - v.startX) * raw;
        v.y = v.startY + (v.targetY - v.startY) * ease;
        if (raw >= 1) {
          v.x = v.targetX;
          v.y = v.targetY;
          v.squashTimer = 0.17;
        }
      }
      if (v.spawnElapsed < 0.24) {
        v.spawnElapsed = Math.min(0.24, v.spawnElapsed + dt);
        const s = easeOutBack(v.spawnElapsed / 0.24);
        v.scaleX = s;
        v.scaleY = s;
      } else if (v.squashTimer > 0) {
        v.squashTimer = Math.max(0, v.squashTimer - dt);
        const amt = Math.sin((v.squashTimer / 0.17) * Math.PI) * 0.16;
        v.scaleX = 1 + amt;
        v.scaleY = 1 - amt * 0.85;
      } else {
        v.scaleX = 1;
        v.scaleY = 1;
      }
    });

    for (let i = this.dyingVisuals.length - 1; i >= 0; i--) {
      const v = this.dyingVisuals[i];
      v.dieElapsed += dt;
      const raw = Math.min(1, v.dieElapsed / 0.16);
      v.scaleX = Math.max(0.05, 1 + raw * 0.25 - raw * 1.15);
      v.scaleY = v.scaleX;
      v.alpha = 1 - raw;
      if (raw >= 1) this.dyingVisuals.splice(i, 1);
    }

    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life += dt;
      if (p.life >= p.maxLife) {
        this.particles.splice(i, 1);
        continue;
      }
      p.vy += 480 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
    }

    for (let i = this.goalOrbs.length - 1; i >= 0; i--) {
      const o = this.goalOrbs[i];
      o.elapsed += dt;
      if (o.elapsed >= o.duration) this.goalOrbs.splice(i, 1);
    }

    for (let i = this.flyingScouts.length - 1; i >= 0; i--) {
      const s = this.flyingScouts[i];
      s.elapsed += dt;
      const t = Math.min(1, s.elapsed / s.duration);
      const inv = 1 - t;
      const px = inv * inv * s.fromX + 2 * inv * t * s.arcX + t * t * s.toX;
      const py = inv * inv * s.fromY + 2 * inv * t * s.arcY + t * t * s.toY;
      if (Math.random() < 0.75) {
        this.particles.push({
          x: px,
          y: py,
          vx: (Math.random() - 0.5) * 40,
          vy: (Math.random() - 0.5) * 40,
          size: 3 + Math.random() * 2.5,
          color: '#ffe680',
          life: 0,
          maxLife: 0.22,
          spin: 0,
        });
      }
      if (t >= 1) {
        this.flyingScouts.splice(i, 1);
      }
    }

    for (let i = this.beams.length - 1; i >= 0; i--) {
      const b = this.beams[i];
      b.elapsed += dt;
      if (b.elapsed >= b.duration) this.beams.splice(i, 1);
    }

    for (let i = this.floats.length - 1; i >= 0; i--) {
      const f = this.floats[i];
      f.elapsed += dt;
      f.y -= 44 * dt;
      if (f.elapsed >= f.duration) this.floats.splice(i, 1);
    }

    if (!this.busy && !this.engine.isWon()) {
      this.idleTime += dt;
      const hintDelay = this.engine.getLevelIndex() === 0 ? 2.5 : 3.8;
      if (this.idleTime >= hintDelay && !this.hintPair) {
        const hint = this.engine.findBestHint();
        if (hint) this.hintPair = [hint.from, hint.to];
      }
    }
  }

  private render() {
    const ctx = this.ctx;
    const w = this.canvas.width / this.dpr;
    const h = this.canvas.height / this.dpr;

    ctx.save();
    ctx.scale(this.dpr, this.dpr);

    // Transparent canvas so the painted coastal harbor scene shines through
    ctx.clearRect(0, 0, w, h);

    if (this.shakeTimer > 0) {
      const m = this.shakeAmp * (this.shakeTimer / 0.26);
      ctx.translate((Math.random() - 0.5) * m * 2, (Math.random() - 0.5) * m * 2);
    }

    const { x, y, width, height, cell } = this.boardRect;
    const framePad = Math.max(7, Math.round(cell * 0.17));
    const exitCols = this.engine.getLevel().exitCols;

    // Exact Stitch driftwood frame (#8B5E34 fill + #C4925A warm light border)
    ctx.save();
    ctx.shadowColor = 'rgba(24, 28, 26, 0.28)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 8;
    ctx.fillStyle = '#8B5E34';
    ctx.beginPath();
    ctx.roundRect(x - framePad, y - framePad, width + framePad * 2, height + framePad * 2, 16);
    ctx.fill();
    ctx.restore();

    ctx.strokeStyle = '#C4925A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(
      x - framePad + 1,
      y - framePad + 1,
      width + framePad * 2 - 2,
      height + framePad * 2 - 2,
      15,
    );
    ctx.stroke();

    // Inner subtle edge around dark board grid
    ctx.strokeStyle = 'rgba(196, 146, 90, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.roundRect(x - 1, y - 1, width + 2, height + 2, 8);
    ctx.stroke();

    // Bottom emerald dock exit markers when level has rescue drops
    if (exitCols.length > 0) {
      const bob = Math.sin(this.clockTime * 4.5) * Math.min(2.4, cell * 0.055);
      const triW = Math.max(4, Math.min(6.5, cell * 0.15));
      const triH = Math.max(5.5, Math.min(8.5, cell * 0.19));
      for (const ec of exitCols) {
        const cx = x + (ec + 0.5) * cell;
        const ey = y + height + 2;
        ctx.fillStyle = '#00513D';
        ctx.beginPath();
        ctx.roundRect(x + ec * cell + 3, ey - 1, cell - 6, framePad + 2, [0, 0, 5, 5]);
        ctx.fill();
        ctx.fillStyle = '#FDBA45';
        ctx.beginPath();
        ctx.moveTo(cx, ey + 1.5 + triH + bob);
        ctx.lineTo(cx - triW, ey + 1.5 + bob);
        ctx.lineTo(cx + triW, ey + 1.5 + bob);
        ctx.closePath();
        ctx.fill();
      }
    }

    // Clip to board interior (#1A2E35 / #233C45 Stitch checkerboard)
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(x, y, width, height, 7);
    ctx.clip();

    for (let r = 0; r < this.engine.rows; r++) {
      for (let c = 0; c < this.engine.cols; c++) {
        const tx = x + c * cell;
        const ty = y + r * cell;
        ctx.fillStyle = (r + c) % 2 === 0 ? '#1A2E35' : '#233C45';
        ctx.fillRect(tx, ty, cell + 0.5, cell + 0.5);

        if (this.plateDisplayHp.has(`${r},${c}`)) {
          if (spriteBank.hasSprites) {
            ctx.save();
            ctx.globalAlpha = 0.92;
            spriteBank.drawPowerup(ctx, 'frosted_glass_plate', tx + cell * 0.5, ty + cell * 0.5, cell * 1.12);
            ctx.restore();
          } else {
            ctx.fillStyle = 'rgba(218, 245, 248, 0.38)';
            ctx.beginPath();
            ctx.roundRect(tx + 2, ty + 2, cell - 4, cell - 4, 7);
            ctx.fill();
          }
          // High-contrast iridescent frost border so objective plates read clearly beneath pieces
          ctx.save();
          ctx.strokeStyle = 'rgba(186, 242, 250, 0.92)';
          ctx.lineWidth = Math.max(2, cell * 0.055);
          ctx.beginPath();
          ctx.roundRect(tx + 2, ty + 2, cell - 4, cell - 4, 7);
          ctx.stroke();
          ctx.restore();
        }
      }
    }

    // Armed booster target preview
    if (this.armedBooster && this.hoverCell && !this.busy && !this.engine.isWon()) {
      ctx.fillStyle = 'rgba(253, 186, 69, 0.26)';
      ctx.strokeStyle = '#FDBA45';
      ctx.lineWidth = 2.5;
      if (this.armedBooster === 'oar') {
        ctx.fillRect(x + this.hoverCell.col * cell, y + this.hoverCell.row * cell, cell, cell);
        ctx.strokeRect(
          x + this.hoverCell.col * cell + 1.5,
          y + this.hoverCell.row * cell + 1.5,
          cell - 3,
          cell - 3,
        );
      } else if (this.armedBooster === 'wave') {
        ctx.fillRect(x, y + this.hoverCell.row * cell, width, cell);
        ctx.strokeRect(x + 1.5, y + this.hoverCell.row * cell + 1.5, width - 3, cell - 3);
      } else if (this.armedBooster === 'pearl') {
        const c0 = Math.max(0, this.hoverCell.col - 1);
        const r0 = Math.max(0, this.hoverCell.row - 1);
        const c1 = Math.min(this.engine.cols - 1, this.hoverCell.col + 1);
        const r1 = Math.min(this.engine.rows - 1, this.hoverCell.row + 1);
        const bw = (c1 - c0 + 1) * cell;
        const bh = (r1 - r0 + 1) * cell;
        ctx.fillRect(x + c0 * cell, y + r0 * cell, bw, bh);
        ctx.strokeRect(x + c0 * cell + 1.5, y + r0 * cell + 1.5, bw - 3, bh - 3);
      }
    } else if (this.hoverCell && !this.busy && !this.engine.isWon()) {
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(x + this.hoverCell.col * cell, y + this.hoverCell.row * cell, cell, cell);
    }

    // Hint glow (accent #D99B26)
    if (this.hintPair && !this.busy && !this.engine.isWon()) {
      const pulse = 0.55 + Math.abs(Math.sin(this.clockTime * 4.8)) * 0.45;
      ctx.strokeStyle = `rgba(253, 186, 69, ${pulse})`;
      ctx.lineWidth = 3;
      for (const p of this.hintPair) {
        ctx.strokeRect(x + p.col * cell + 2, y + p.row * cell + 2, cell - 4, cell - 4);
      }
    }

    // Selection glow
    if (this.selected && !this.busy && !this.engine.isWon()) {
      const pulse = 0.82 + Math.sin(this.clockTime * 7) * 0.18;
      ctx.fillStyle = 'rgba(255, 224, 120, 0.16)';
      ctx.fillRect(x + this.selected.col * cell, y + this.selected.row * cell, cell, cell);
      ctx.strokeStyle = `rgba(255, 226, 118, ${pulse})`;
      ctx.lineWidth = 3.5;
      ctx.strokeRect(
        x + this.selected.col * cell + 2.5,
        y + this.selected.row * cell + 2.5,
        cell - 5,
        cell - 5,
      );
    }

    // Wooden crates
    this.crateDisplayHp.forEach((hp, key) => {
      const [r, c] = key.split(',').map(Number);
      const shake = this.crateShake.get(key) ?? 0;
      const ox = shake > 0 ? Math.sin(shake * 80) * 3 : 0;
      drawCrate(ctx, x + c * cell + ox, y + r * cell, cell, hp);
    });

    const gemRadius = cell * 0.42;
    const draggedId =
      this.isDragging && this.dragCell
        ? this.engine.getGrid()[this.dragCell.row]?.[this.dragCell.col]?.piece?.id ?? -1
        : -1;

    // Dying pop-outs
    for (const v of this.dyingVisuals) {
      ctx.save();
      ctx.globalAlpha = Math.max(0, v.alpha);
      ctx.translate(x + (v.x + 0.5) * cell, y + (v.y + 0.5) * cell);
      ctx.scale(v.scaleX, v.scaleY);
      if (v.piece.kind === 'drop') drawDropItem(ctx, gemRadius, v.piece.drop, this.clockTime);
      else drawGem(ctx, gemRadius, v.piece.color, v.piece.power, this.clockTime);
      ctx.restore();
    }

    // Active gems & drops
    let draggedPiece: VisualPiece | null = null;
    this.visuals.forEach((v) => {
      if (v.id === draggedId) {
        draggedPiece = v;
        return;
      }
      ctx.save();
      ctx.translate(x + (v.x + 0.5) * cell, y + (v.y + 0.5) * cell);
      ctx.scale(Math.max(0.05, v.scaleX), Math.max(0.05, v.scaleY));
      if (v.piece.kind === 'drop') drawDropItem(ctx, gemRadius, v.piece.drop, this.clockTime);
      else drawGem(ctx, gemRadius, v.piece.color, v.piece.power, this.clockTime);
      ctx.restore();
    });

    if (draggedPiece) {
      const v = draggedPiece as VisualPiece;
      ctx.save();
      ctx.translate(
        x + (v.x + 0.5) * cell + this.dragOffset.x,
        y + (v.y + 0.5) * cell + this.dragOffset.y,
      );
      ctx.scale(1.09, 1.09);
      if (v.piece.kind === 'drop') drawDropItem(ctx, gemRadius, v.piece.drop, this.clockTime);
      else drawGem(ctx, gemRadius, v.piece.color, v.piece.power, this.clockTime);
      ctx.restore();
    }

    // Barnacle Lock overlays (drawn over locked gems)
    const lockGrid = this.engine.getGrid();
    for (let r = 0; r < this.engine.rows; r++) {
      for (let c = 0; c < this.engine.cols; c++) {
        if ((lockGrid[r]?.[c]?.barnacleHp ?? 0) > 0) {
          spriteBank.drawPowerup(
            ctx,
            'barnacle_lock',
            x + (c + 0.5) * cell,
            y + (r + 0.5) * cell,
            cell * 1.02,
          );
        }
      }
    }

    // Rising Tide animated sea waterline (Chapter 2 & Daily Tide)
    const tideH = this.engine.getTideHeight();
    if (tideH > 0) {
      const topY = y + (this.engine.rows - tideH) * cell;
      ctx.save();
      ctx.beginPath();
      ctx.moveTo(x, y + height);
      ctx.lineTo(x, topY);
      const segments = 24;
      for (let i = 0; i <= segments; i++) {
        const wx = x + (width * i) / segments;
        const wy =
          topY + Math.sin(this.clockTime * 3.1 + i * 0.65) * Math.min(4.5, cell * 0.08);
        ctx.lineTo(wx, wy);
      }
      ctx.lineTo(x + width, y + height);
      ctx.closePath();

      const waterGrad = ctx.createLinearGradient(0, topY, 0, y + height);
      waterGrad.addColorStop(0, 'rgba(140, 224, 232, 0.34)');
      waterGrad.addColorStop(0.28, 'rgba(36, 116, 214, 0.22)');
      waterGrad.addColorStop(1, 'rgba(0, 81, 61, 0.28)');
      ctx.fillStyle = waterGrad;
      ctx.fill();

      ctx.beginPath();
      for (let i = 0; i <= segments; i++) {
        const wx = x + (width * i) / segments;
        const wy =
          topY + Math.sin(this.clockTime * 3.1 + i * 0.65) * Math.min(4.5, cell * 0.08);
        if (i === 0) ctx.moveTo(wx, wy);
        else ctx.lineTo(wx, wy);
      }
      ctx.strokeStyle = 'rgba(235, 252, 255, 0.88)';
      ctx.lineWidth = Math.max(2, cell * 0.055);
      ctx.stroke();
      ctx.restore();
    }

    // Blast beam & shockwave FX
    for (const b of this.beams) {
      const t = b.elapsed / b.duration;
      const fade = 1 - t;
      ctx.save();
      ctx.globalAlpha = fade;
      if (b.kind === 'row' || b.kind === 'cross') {
        const by = y + (b.row + 0.5) * cell;
        const bh = cell * (0.5 * fade + 0.14);
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(x, by - bh / 2, width, bh);
      }
      if (b.kind === 'col' || b.kind === 'cross') {
        const bx = x + (b.col + 0.5) * cell;
        const bw = cell * (0.5 * fade + 0.14);
        ctx.fillStyle = '#fff5b8';
        ctx.fillRect(bx - bw / 2, y, bw, height);
      }
      if (b.kind === 'megacross') {
        for (let off = -1; off <= 1; off++) {
          const by = y + (b.row + off + 0.5) * cell;
          ctx.fillStyle = '#ffe582';
          ctx.fillRect(x, by - cell * 0.28, width, cell * 0.56 * fade + 6);
          const bx = x + (b.col + off + 0.5) * cell;
          ctx.fillRect(bx - cell * 0.28, y, cell * 0.56 * fade + 6, height);
        }
      }
      if (b.kind === 'bomb' || b.kind === 'superbomb') {
        const cx = x + (b.col + 0.5) * cell;
        const cy = y + (b.row + 0.5) * cell;
        const maxR = b.kind === 'superbomb' ? 3.2 : 1.9;
        ctx.beginPath();
        ctx.arc(cx, cy, cell * (0.4 + t * maxR), 0, Math.PI * 2);
        ctx.strokeStyle = '#ffe680';
        ctx.lineWidth = (b.kind === 'superbomb' ? 12 : 8) * fade + 2;
        ctx.stroke();
      }
      if (b.kind === 'sweep') {
        ctx.fillStyle = `rgba(255, 248, 210, ${fade * 0.85})`;
        ctx.fillRect(x, y, width, height);
      }
      if (b.kind === 'prism' && b.targets) {
        const sx = x + (b.col + 0.5) * cell;
        const sy = y + (b.row + 0.5) * cell;
        ctx.strokeStyle = b.color;
        ctx.lineWidth = 4 * fade + 1.5;
        for (const p of b.targets) {
          ctx.beginPath();
          ctx.moveTo(sx, sy);
          ctx.lineTo(x + (p.col + 0.5) * cell, y + (p.row + 0.5) * cell);
          ctx.stroke();
        }
      }
      ctx.restore();
    }

    ctx.restore(); // End board clip

    // Flying Homing Scouts soar OVER the frame for awesome tactile pop!
    for (const s of this.flyingScouts) {
      const t = Math.min(1, s.elapsed / s.duration);
      const inv = 1 - t;
      const px = inv * inv * s.fromX + 2 * inv * t * s.arcX + t * t * s.toX;
      const py = inv * inv * s.fromY + 2 * inv * t * s.arcY + t * t * s.toY;
      const scale = 1.15 + Math.sin(t * Math.PI) * 0.45;
      ctx.save();
      ctx.translate(px, py);
      ctx.scale(scale, scale);
      drawScoutSpinner(ctx, gemRadius * 0.86, s.color, this.clockTime, true);
      if (s.payload === 'bomb') {
        ctx.beginPath();
        ctx.arc(0, 0, gemRadius * 0.34, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe582';
        ctx.fill();
      }
      ctx.restore();
    }

    // Sparkling goal orbs zipping upward toward the Goal Bar
    for (const o of this.goalOrbs) {
      const t = Math.min(1, o.elapsed / o.duration);
      const inv = 1 - t;
      const px = inv * inv * o.sx + 2 * inv * t * o.cx + t * t * o.tx;
      const py = inv * inv * o.sy + 2 * inv * t * o.cy + t * t * o.ty;
      ctx.save();
      ctx.globalAlpha = 1 - t * 0.55;
      ctx.fillStyle = o.color;
      ctx.beginPath();
      ctx.arc(px, py, 6.5 * (1 - t * 0.35), 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.restore();
    }

    // Shard / splinter / glass particles
    for (const p of this.particles) {
      const fade = 1 - p.life / p.maxLife;
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.fillStyle = p.color;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.life * p.spin);
      ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size);
      ctx.restore();
    }

    // Crisp score popups
    for (const f of this.floats) {
      const fade = 1 - f.elapsed / f.duration;
      ctx.save();
      ctx.globalAlpha = Math.max(0, fade);
      ctx.font = '700 18px "Bricolage Grotesque", system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.lineWidth = 4;
      ctx.strokeStyle = 'rgba(20, 30, 38, 0.72)';
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    }

    ctx.restore();
  }

  getLevelCount(): number {
    return GEM_LEVELS.length;
  }

  dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResizeBound);
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    this.canvas.removeEventListener('pointerdown', this.onPointerDownBound);
    window.removeEventListener('pointermove', this.onPointerMoveBound);
    window.removeEventListener('pointerup', this.onPointerUpBound);
    window.removeEventListener('pointercancel', this.onPointerUpBound);
    this.audio.dispose();
  }
}
