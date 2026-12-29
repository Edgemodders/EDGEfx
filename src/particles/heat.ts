// Materials whose colour comes from heat: fire, smoke and sparks (blackbodyradiation), and lightning. They have
// no colour of their own to set, only a hue that turns what the heat gives, so a colour picked for one becomes
// the turn that brings it nearest. HueShift adds to the hue, round the wheel: the game's own red fires have 0.95
// to 0.97, which takes orange to red, and its red lightning 0.32. No VS Code imports.

export type Rgb = [number, number, number];

/** A colour's hue and strength, each 0 to 1. */
export function hueOf([r, g, b]: Rgb): { hue: number; strength: number } {
  const [high, low] = [Math.max(r, g, b), Math.min(r, g, b)];
  const d = high - low;
  if (!d) return { hue: 0, strength: 0 };
  const h = high === r ? (g - b) / d : high === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return { hue: ((h / 6) % 1 + 1) % 1, strength: d / high };
}

/** A full, bright colour of a hue, as 0 to 255. */
export function ofHue(hue: number, strength = 0.9): Rgb {
  return [5, 3, 1].map((n) => { const k = (n + hue * 6) % 6; return Math.round(255 * (1 - strength * Math.max(0, Math.min(k, 4 - k, 1)))); }) as Rgb;
}

/** The hue a material's heat gives with no turn: about orange for fire, about blue for lightning. Nothing for a material that is not of this kind. */
export function heatHue(material: string): number | undefined {
  // Fire's 0.04 is from the game's own red fires, whose 0.95 to 0.97 takes it to red. With 0.07 (until 2026-12-29) a red
  // picked for a fire played pink and a blue cyan, each 0.03 round the wheel too far (EDGEweb's run in the game).
  return /blackbody/i.test(material) ? 0.04 : /lightning_plasma/i.test(material) ? 0.65 : undefined;
}

/** The turn that takes a material's heat nearest to a colour, 0 to 1. */
export const turnTo = (from: number, rgb: Rgb): number => Number((((hueOf(rgb).hue - from) % 1 + 1) % 1).toFixed(3));
