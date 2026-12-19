import { hueOf } from '../particles/heat.ts';

/** The colours a modder can name, as the game's own particles often are. */
export const COLOURS: Record<string, [number, number, number]> = {
  red: [255, 40, 30], orange: [255, 120, 20], yellow: [255, 220, 40], green: [40, 230, 80], cyan: [20, 220, 255],
  blue: [40, 110, 255], purple: [150, 60, 255], pink: [255, 60, 190], white: [255, 255, 255],
};

/** The name nearest to a colour, for naming what is made in it. */
export function nearestName(rgb: [number, number, number]): string {
  const { hue, strength } = hueOf(rgb);
  if (strength < 0.15) return Math.max(...rgb) > 60 ? 'white' : 'dark';
  const apart = (h: number) => { const d = Math.abs(h - hue); return Math.min(d, 1 - d); };
  return Object.entries(COLOURS).filter(([n]) => n !== 'white').sort(([, a], [, b]) => apart(hueOf(a).hue) - apart(hueOf(b).hue))[0][0];
}
