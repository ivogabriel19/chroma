import { describe, it, expect } from 'vitest';
import {
  hexToHsl,
  hslToHex,
  generatePalette,
  randomBaseColor,
} from './colors';

// ─────────────────────────────────────────────
// hexToHsl
// ─────────────────────────────────────────────

describe('hexToHsl', () => {
  it('convierte rojo puro a HSL', () => {
    expect(hexToHsl('#ff0000')).toEqual({ h: 0, s: 100, l: 50 });
  });

  it('convierte blanco a HSL', () => {
    expect(hexToHsl('#ffffff')).toEqual({ h: 0, s: 0, l: 100 });
  });

  it('convierte negro a HSL', () => {
    expect(hexToHsl('#000000')).toEqual({ h: 0, s: 0, l: 0 });
  });

  it('convierte verde puro a HSL', () => {
    expect(hexToHsl('#00ff00')).toEqual({ h: 120, s: 100, l: 50 });
  });

  it('convierte azul puro a HSL', () => {
    expect(hexToHsl('#0000ff')).toEqual({ h: 240, s: 100, l: 50 });
  });
});

// ─────────────────────────────────────────────
// hslToHex
// ─────────────────────────────────────────────

describe('hslToHex', () => {
  it('convierte HSL rojo a hex', () => {
    expect(hslToHex({ h: 0, s: 100, l: 50 })).toBe('#ff0000');
  });

  it('convierte HSL blanco a hex', () => {
    expect(hslToHex({ h: 0, s: 0, l: 100 })).toBe('#ffffff');
  });

  it('convierte HSL negro a hex', () => {
    expect(hslToHex({ h: 0, s: 0, l: 0 })).toBe('#000000');
  });

  it('hexToHsl y hslToHex son idempotentes (round-trip estable)', () => {
    // La segunda conversión debe ser estable: hex→hsl→hex→hsl produce el mismo HSL
    const original = '#3a86ff';
    const hsl = hexToHsl(original);
    const hex2 = hslToHex(hsl);
    const hsl2 = hexToHsl(hex2);
    expect(hsl2).toEqual(hsl);
  });
});

// ─────────────────────────────────────────────
// generatePalette
// ─────────────────────────────────────────────

describe('generatePalette', () => {
  it('devuelve la cantidad de colores solicitada', () => {
    expect(generatePalette('analogous', 5)).toHaveLength(5);
    expect(generatePalette('triadic', 3)).toHaveLength(3);
    expect(generatePalette('tetradic', 4)).toHaveLength(4);
  });

  it('usa el hex base cuando se provee', () => {
    const baseHex = '#ff0000';
    const palette = generatePalette('complementary', 2, baseHex);
    // El primer color debe tener hue 0 (rojo)
    expect(palette[0].hsl.h).toBe(0);
  });

  it('armonía complementaria genera colores a ~180° de diferencia', () => {
    const palette = generatePalette('complementary', 2, '#ff0000');
    const diff = Math.abs(palette[1].hsl.h - palette[0].hsl.h);
    expect(diff).toBe(180);
  });

  it('armonía triádica genera colores a ~120° entre sí', () => {
    const palette = generatePalette('triadic', 3, '#ff0000');
    expect(palette[0].hsl.h).toBe(0);
    expect(palette[1].hsl.h).toBe(120);
    expect(palette[2].hsl.h).toBe(240);
  });

  it('armonía monocromática usa el mismo hue en todos los colores', () => {
    const palette = generatePalette('monochromatic', 4, '#ff0000');
    const hues = palette.map(c => c.hsl.h);
    expect(new Set(hues).size).toBe(1);
  });

  it('armonía tetrádica genera colores a ~90° entre sí', () => {
    const palette = generatePalette('tetradic', 4, '#ff0000');
    expect(palette[0].hsl.h).toBe(0);
    expect(palette[1].hsl.h).toBe(90);
    expect(palette[2].hsl.h).toBe(180);
    expect(palette[3].hsl.h).toBe(270);
  });

  it('armonía split-complementary genera base + 150° + 210°', () => {
    const palette = generatePalette('split-complementary', 3, '#ff0000');
    expect(palette[0].hsl.h).toBe(0);
    expect(palette[1].hsl.h).toBe(150);
    expect(palette[2].hsl.h).toBe(210);
  });

  it('armonía análoga genera colores adyacentes en el círculo', () => {
    // Usamos verde (hue=120) para evitar el wrap-around en 0/360
    const palette = generatePalette('analogous', 3, '#00ff00');
    // Con 3 colores y base hue=120: [90, 120, 150]
    const hues = palette.map(c => c.hsl.h).sort((a, b) => a - b);
    expect(hues[1] - hues[0]).toBe(30);
    expect(hues[2] - hues[1]).toBe(30);
  });

  it('cada color tiene hex válido', () => {
    const palette = generatePalette('analogous', 5);
    for (const color of palette) {
      expect(color.hex).toMatch(/^#[0-9a-f]{6}$/);
      expect(color.name).toBeNull();
    }
  });
});

// ─────────────────────────────────────────────
// randomBaseColor
// ─────────────────────────────────────────────

describe('randomBaseColor', () => {
  it('genera saturación en rango 55–85 y luminosidad en rango 40–60', () => {
    for (let i = 0; i < 50; i++) {
      const { s, l } = randomBaseColor();
      expect(s).toBeGreaterThanOrEqual(55);
      expect(s).toBeLessThanOrEqual(85);
      expect(l).toBeGreaterThanOrEqual(40);
      expect(l).toBeLessThanOrEqual(60);
    }
  });

  it('genera hue en rango 0–359', () => {
    for (let i = 0; i < 20; i++) {
      const { h } = randomBaseColor();
      expect(h).toBeGreaterThanOrEqual(0);
      expect(h).toBeLessThan(360);
    }
  });
});
