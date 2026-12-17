import { Cam, Renderer } from '../gl/renderer';
import { Art } from '../gl/textures';
export interface SceneFrame { progress: number; time: number; aspect: number; px: number; py: number }
export type SceneBuilder = (r: Renderer, art: Art) => (f: SceneFrame) => Cam;

/** orbit camera that keeps the subject clear of the text: right side on desktop, upper half on phones */
export function orbit(f: SceneFrame, yaw: number, pitch: number, dist: number, at: [number, number, number]): Cam {
  const wide = f.aspect > 1.05;
  const d = dist * (wide ? Math.max(1, 1.45 / f.aspect) : Math.max(1.05, 0.9 / f.aspect));
  const y = yaw + f.px * 0.18, p = pitch + f.py * 0.08;
  return {
    eye: [at[0] + d * Math.cos(p) * Math.sin(y), at[1] + d * Math.sin(p), at[2] + d * Math.cos(p) * Math.cos(y)],
    at, fov: 0.62, shift: wide ? [0.34, 0] : [0, 0.2],
  };
}
