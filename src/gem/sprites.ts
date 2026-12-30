import type { DropKind, GemColor, GemPower, PieceTheme } from './types';

export type ScaleTag = '1x' | '2x' | '3x';

interface FrameRect {
  x: number;
  y: number;
  w: number;
  h: number;
  row: number;
  col: number;
}

interface ScaleAtlas {
  image: string;
  tileSize: number;
  width: number;
  height: number;
  frames: Record<string, FrameRect>;
}

interface SheetAtlasJson {
  sheet: string;
  cols: number;
  rows: number;
  count: number;
  scales: Record<ScaleTag, ScaleAtlas>;
}

interface LoadedSheet {
  image: HTMLImageElement;
  atlas: ScaleAtlas;
}

export const GEM_THEME_SPRITES: Record<PieceTheme, Record<GemColor, string>> = {
  core: {
    ruby: 'ruby_coral_starfish',
    sapphire: 'sapphire_sea_glass_drop',
    emerald: 'emerald_sand_dollar',
    topaz: 'topaz_amber_scallop',
    amethyst: 'amethyst_jellyfish_bell',
  },
  reef: {
    ruby: 'coral_seahorse',
    sapphire: 'aqua_spiral_conch',
    emerald: 'lime_kelp_turtle',
    topaz: 'golden_sun_urchin',
    amethyst: 'plum_manta_ray',
  },
  deep: {
    ruby: 'rose_cowrie_shell',
    sapphire: 'cobalt_anchor_pebble',
    emerald: 'mint_sea_leaf',
    topaz: 'bronze_nautilus',
    amethyst: 'opal_crescent_moon',
  },
  harbor: {
    ruby: 'harbor_life_ring',
    sapphire: 'harbor_anchor',
    emerald: 'harbor_compass',
    topaz: 'harbor_ship_wheel',
    amethyst: 'harbor_rope_knot',
  },
  kelp: {
    ruby: 'kelp_fan_coral',
    sapphire: 'kelp_manta_ray',
    emerald: 'kelp_frond',
    topaz: 'kelp_pufferfish',
    amethyst: 'kelp_anemone',
  },
  moonlit: {
    ruby: 'moonlit_garnet_star',
    sapphire: 'moonlit_crescent_wave',
    emerald: 'moonlit_spark_shell',
    topaz: 'moonlit_lantern_star',
    amethyst: 'moonlit_nautilus',
  },
};

export const GEM_COLOR_SPRITE: Record<GemColor, string> = GEM_THEME_SPRITES.core;

export const POWER_SPRITE: Record<GemPower, string> = {
  row: 'wave_dart_row',
  col: 'tide_column_col',
  scout: 'otter_scout',
  bomb: 'pearl_bomb',
  prism: 'tide_whirl',
  cross: 'riptide_cross',
  flare: 'harbor_flare',
  conch: 'siren_conch',
};

export const DROP_SPRITE: Record<DropKind, string> = {
  lantern: 'harbor_lantern',
  treasure: 'treasure_chest',
  bottle: 'message_bottle',
};

export function pickSpriteScale(): ScaleTag {
  if (typeof window === 'undefined') return '2x';
  const dpr = window.devicePixelRatio || 1;
  if (dpr >= 2.5) return '3x';
  if (dpr >= 1.35) return '2x';
  return '1x';
}

function baseUrl(): string {
  const raw = import.meta.env.BASE_URL || '/';
  return raw.endsWith('/') ? raw : `${raw}/`;
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = (err) => reject(err);
    img.src = src;
  });
}

async function loadSheet(name: string, scale: ScaleTag): Promise<LoadedSheet> {
  const root = `${baseUrl()}sprites/`;
  const res = await fetch(`${root}${name}.json`);
  if (!res.ok) throw new Error(`Failed to load ${name}.json (${res.status})`);
  const json = (await res.json()) as SheetAtlasJson;
  const atlas = json.scales[scale] ?? json.scales['2x'];
  const image = await loadImage(`${root}${atlas.image}`);
  return { image, atlas };
}

class SeaGlassSpriteBank {
  private pieces: LoadedSheet | null = null;
  private piecesExt: LoadedSheet | null = null;
  private powerups: LoadedSheet | null = null;
  private powerupsExt: LoadedSheet | null = null;
  private started = false;
  private loadingPromise: Promise<void> | null = null;
  private activeTheme: PieceTheme = 'core';

  setTheme(theme: PieceTheme) {
    this.activeTheme = theme;
  }

  getPieceSpriteName(color: GemColor): string {
    return GEM_THEME_SPRITES[this.activeTheme]?.[color] ?? GEM_THEME_SPRITES.core[color];
  }

  ensureLoaded(): Promise<void> {
    if (this.loadingPromise) return this.loadingPromise;
    if (this.started) return Promise.resolve();
    this.started = true;
    const scale = pickSpriteScale();
    this.loadingPromise = Promise.all([
      loadSheet('seaglass_pieces', scale),
      loadSheet('seaglass_powerups', scale),
      loadSheet('seaglass_pieces_ch4_6', scale).catch(() => null),
      loadSheet('seaglass_powerups_ext', scale).catch(() => null),
    ])
      .then(([pieces, powerups, piecesExt, powerupsExt]) => {
        this.pieces = pieces;
        this.powerups = powerups;
        this.piecesExt = piecesExt;
        this.powerupsExt = powerupsExt;
      })
      .catch(() => {
        // Keep graceful procedural canvas fallback if sprites fail to load
      });
    return this.loadingPromise;
  }

  get hasSprites(): boolean {
    return this.pieces !== null && this.powerups !== null;
  }

  drawPiece(
    ctx: CanvasRenderingContext2D,
    name: string,
    cx: number,
    cy: number,
    size: number,
  ): boolean {
    const candidates = [this.pieces, this.piecesExt];
    for (const sheet of candidates) {
      if (!sheet) continue;
      const frame = sheet.atlas.frames[name];
      if (!frame) continue;
      const half = size * 0.5;
      ctx.drawImage(sheet.image, frame.x, frame.y, frame.w, frame.h, cx - half, cy - half, size, size);
      return true;
    }
    return false;
  }

  drawPowerup(
    ctx: CanvasRenderingContext2D,
    name: string,
    cx: number,
    cy: number,
    size: number,
  ): boolean {
    const candidates = [this.powerups, this.powerupsExt];
    for (const sheet of candidates) {
      if (!sheet) continue;
      const frame = sheet.atlas.frames[name];
      if (!frame) continue;
      const half = size * 0.5;
      ctx.drawImage(sheet.image, frame.x, frame.y, frame.w, frame.h, cx - half, cy - half, size, size);
      return true;
    }
    return false;
  }
}

export const spriteBank = new SeaGlassSpriteBank();
