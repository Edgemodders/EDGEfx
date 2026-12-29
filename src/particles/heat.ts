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

/** The turn that takes a material's heat nearest to a colour, 0 to 1, if the hue turned evenly round the wheel. */
export const turnTo = (from: number, rgb: Rgb): number => Number((((hueOf(rgb).hue - from) % 1 + 1) % 1).toFixed(3));

/**
 * A fire's turns, and the hue its flames show in the game for each, in degrees: it does not turn evenly. Measured in the
 * game by EDGEweb on 2026-12-29 (lib_fire_medium at each turn, the middle hue of its bright flames): 0.58 cyan, 192;
 * 0.60, 199; 0.61 light blue, 203; 0.62 blue, 208; 0.63 blue, 229; 0.64 indigo, 268; 0.66 violet, 286; 0.70 purple,
 * 305; 0.74 magenta, 311. Steep from 0.62 on. Red at 0.96, from the game's own red fires
 * (0.95 to 0.97) and played red at 0.967. No turn is orange (0.04 of the wheel). Green at 0.30 is a guess: green played
 * green at 0.299 on 2026-12-28, its hue not measured.
 */
const FIRE: [turn: number, hue: number][] = [[0, 14], [0.3, 133], [0.58, 192], [0.6, 199], [0.61, 203], [0.62, 208], [0.63, 229], [0.64, 268], [0.66, 286], [0.7, 305], [0.74, 311], [0.96, 360], [1, 374]];
const fireMaterial = (material: string) => /blackbody/i.test(material);

/** The hue a turn gives a material whose colour comes from heat, 0 to 1. */
export function shownHue(material: string, turn: number): number {
  if (!fireMaterial(material)) return ((heatHue(material) ?? 0) + turn) % 1;
  const t = ((turn % 1) + 1) % 1;
  const i = Math.max(0, FIRE.findIndex(([at], k) => t <= at && k > 0) - 1);
  const [[t0, h0], [t1, h1]] = [FIRE[i], FIRE[i + 1]];
  return (((h0 + ((t - t0) / (t1 - t0)) * (h1 - h0)) / 360) % 1 + 1) % 1;
}

/** The turn that brings a material whose colour comes from heat nearest to a colour, 0 to 1. */
export function turnFor(material: string, rgb: Rgb): number {
  if (!fireMaterial(material)) return turnTo(heatHue(material) ?? 0, rgb);
  let want = hueOf(rgb).hue * 360;
  if (want < FIRE[0][1]) want += 360; // red's side of orange is at the wheel's end
  const i = Math.max(0, FIRE.findIndex(([, h], k) => want <= h && k > 0) - 1);
  const [[t0, h0], [t1, h1]] = [FIRE[i], FIRE[i + 1]];
  return Number(((t0 + ((want - h0) / (h1 - h0)) * (t1 - t0)) % 1).toFixed(3));
}
