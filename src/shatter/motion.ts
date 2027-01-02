// How a shape's pieces move: each piece's start worked out here (where it is, which way and how fast it flies, how it
// spins), the rest left to the game's own modules (drag, gravity, collision). As played in the game on 2026-12-31
// (docs/testing.md, "3D effects, the probe"). No VS Code imports.
import type { Piece } from './pieces.ts';
import type { V3 } from './shape.ts';

export type Motion = 'burst' | 'fall' | 'drift';
export const MOTIONS: { id: Motion; label: string }[] = [
  { id: 'burst', label: 'Burst: pushed out from inside' },
  { id: 'fall', label: 'Fall: dropping to the ground' },
  { id: 'drift', label: 'Drift: spinning off slowly' },
];

export interface Start { at: V3; v: V3; spin: V3 }
export interface Physics { gravity?: number; drag?: number; collide?: boolean }

const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a: V3, k: number): V3 => [a[0] * k, a[1] * k, a[2] * k];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const unit = (a: V3): V3 => mul(a, 1 / (Math.hypot(...a) || 1));

/**
 * Each piece's start. `strength` is the speed of a burst in metres a second; a fall and a drift take a part of it. The
 * push comes from a point a little below the centre, so pieces nearer it fly faster, and its side push spins them.
 */
export function startsOf(pieces: Piece[], motion: Motion, strength: number): { starts: Start[]; physics: Physics } {
  if (!(strength >= 0.1 && strength <= 50)) throw new Error('Strength is from 0.1 to 50 metres a second.');
  const radius = Math.max(...pieces.map((p) => Math.hypot(...p.centre))) || 1;
  const from: V3 = [0, 0, -0.4 * radius];
  const speed = motion === 'burst' ? strength : motion === 'fall' ? strength * 0.2 : strength * 0.4;
  const turn = motion === 'drift' ? 0.6 : 1;
  const starts = pieces.map((p, i) => {
    const d = sub(p.centre, from);
    const dir = unit(d);
    const near = 1.3 - 0.5 * (Math.hypot(...d) / (1.4 * radius));
    const side = unit(cross(dir, i % 2 ? [0, 0, 1] : [1, 0, 0]));
    return { at: p.centre, v: mul(dir, speed * near), spin: mul(side, (2 + (i % 5) * 0.8) * turn) };
  });
  const physics: Physics = motion === 'burst' ? { drag: 1.2 } : motion === 'fall' ? { gravity: 9.8, collide: true } : { drag: 0.2 };
  return { starts, physics };
}

type Json = Record<string, any>;

/**
 * The modules of one piece, with fresh handles from `id`. The game's paper scrap, which a piece is made from, has six
 * that set a start and five that change it over its life, and EDGEfx keeps that count (adding one is not tried in the
 * game), so each motion fills five: a burst and a drift a speed over life of 1 and drag; a fall gravity and collision.
 * No hold on the speed: multiplying it by 0 for a while wipes it out (seen 2026-12-30).
 */
export function modules(s: Start, physics: Physics, life: number, id: () => string): Json[] {
  const H = (Data: Json) => ({ HandleId: id(), Data });
  const vec = ([x, y, z]: V3, w = 0) => ({ $type: 'Vector4', W: w, X: x, Y: y, Z: z });
  const fconst = (value: number) => H({ $type: 'CEvaluatorFloatConst', value });
  const vconst = (v: V3) => H({ $type: 'CEvaluatorVectorConst', freeAxes: 'FVA_Three', spill: 1, value: vec(v) });
  const vcurve = (points: [number, V3][]) => H({ $type: 'CEvaluatorVectorCurve', curves: { InterpolationType: 'Linear', LinkType: 'ESLT_Normal', Elements: points.map(([Point, v]) => ({ Point, Value: vec(v, v[0]) })) }, freeAxes: 'FVA_Three', numberOfCurveSamples: 16, spill: 1 });
  const mod = (type: string, group: string, name: string, rest: Json) => H({ $type: `CParticle${type}`, editorGroup: group, editorName: name, isEnabled: 1, seed: 0, ...rest });
  const out = [
    mod('InitializerLifeTime', 'Default', 'Lifetime', { lifeTime: fconst(life) }),
    mod('InitializerPosition', 'Location', 'Initial position', { offset: 0, position: vconst(s.at), worldSpace: 0 }),
    mod('InitializerRotation3D', 'Rotation', 'Initial rotation 3D', { rotation: vconst([0, 0, 0]) }),
    mod('InitializerRotationRate3D', 'Rotation', 'Initial rotation rate 3D', { rotationRate: vconst([0, 0, 0]) }),
    mod('InitializerSize', 'Size', 'Initial size', { scale: 1, size: vconst([1, 1, 1]) }),
    mod('InitializerVelocity', 'Velocity', 'Initial velocity', { scale: 1, velocity: vconst(s.v), worldSpace: 0 }),
    // It sets the spin, it does not multiply it, so a fall's pieces stop turning once they are down (EDGEweb's run, 2026-12-31:
    // held all their life, they kept turning on the ground). A fall lands in well under a second; the spin is gone by 30%.
    mod('ModificatorRotationRate3DOverLife', 'Rotation', '3D rotation rate over life', { rotationRate: vcurve(physics.collide ? [[0, s.spin], [0.15, s.spin], [0.3, [0, 0, 0]], [1, [0, 0, 0]]] : [[0, s.spin], [1, s.spin]]) }),
    mod('ModificatorSizeOverLife', 'Size', 'Size over life', { modulate: 1, scale: 1, size: vcurve([[0, [1, 1, 1]], [0.7, [1, 1, 1]], [1, [0, 0, 0]]]) }),
    mod('ModificatorTextureAnimation', 'Material', 'Texture animation', { animationMode: 'TAM_LifeTime', animationSpeed: fconst(1), initialFrame: fconst(0) }),
  ];
  if (physics.collide) {
    out.push(mod('ModificatorAcceleration', 'Velocity', 'Gravity', { direction: vconst([0, 0, -1]), scale: fconst(physics.gravity ?? 9.8), worldSpace: 1 }));
    out.push(mod('ModificatorCollision', 'Physics', 'Collision', { angularVelocityDamp: 0.5, disableGravity: 0, dynamicFriction: 0.15, killOnCollision: 0, particleMass: 0.1, particleRadius: 0.05, restitution: 0.3, staticFriction: 0, useGPUAcceleration: 1, velocityDamp: 0 }));
  } else {
    out.push(mod('ModificatorVelocityOverLife', 'Velocity', 'Velocity over life', { absolute: 0, modulate: 1, scale: 1, velocity: vcurve([[0, [1, 1, 1]], [1, [1, 1, 1]]]) }));
    out.push(mod('ModificatorDrag', 'Velocity', 'Drag', { dragCoefficient: fconst(1), scale: physics.drag ?? 1 }));
  }
  return out;
}
