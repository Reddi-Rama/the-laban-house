import { V3, M4, add, sub, scale, cross, norm, rng } from './math';

export interface Geo { pos: number[]; nrm: number[]; uv: number[]; idx: number[] }
const empty = (): Geo => ({ pos: [], nrm: [], uv: [], idx: [] });

/** Smooth-shaded grid from a surface function f(u, v). */
export function grid(nu: number, nv: number, f: (u: number, v: number) => V3, uvf?: (u: number, v: number, p: V3) => [number, number]): Geo {
  const g = empty(), pts: V3[] = [];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const u = i / nu, v = j / nv, p = f(u, v);
    pts.push(p); g.pos.push(...p); g.uv.push(...(uvf ? uvf(u, v, p) : [u, v]));
  }
  const at = (i: number, j: number) => pts[j * (nu + 1) + i];
  for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
    const du = sub(at(Math.min(i + 1, nu), j), at(Math.max(i - 1, 0), j));
    let dv = sub(at(i, Math.min(j + 1, nv)), at(i, Math.max(j - 1, 0)));
    let n = cross(dv, du);
    if (Math.hypot(...n) < 1e-7) { // pole: borrow the neighbouring ring
      const k = j === 0 ? 1 : nv - 1;
      dv = sub(at(i, Math.min(k + 1, nv)), at(i, Math.max(k - 1, 0)));
      n = cross(dv, sub(at((i + 1) % nu, k), at((i + nu - 1) % nu, k)));
    }
    g.nrm.push(...norm(n));
  }
  for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) {
    const a = j * (nu + 1) + i, b = a + nu + 1;
    g.idx.push(a, b, a + 1, a + 1, b, b + 1);
  }
  return g;
}

/** Surface of revolution. profile = [radius, height] pairs. u = 0.5 faces the camera. */
export function lathe(profile: [number, number][], seg = 96, a0 = -Math.PI, a1 = Math.PI): Geo {
  const n = profile.length - 1;
  return grid(seg, n, (u, v) => {
    const [r, y] = profile[Math.round(v * n)], a = a0 + (a1 - a0) * u;
    return [r * Math.sin(a), y, r * Math.cos(a)];
  });
}

export function tube(path: V3[], radius: (t: number) => number, sides = 10): Geo {
  const n = path.length - 1;
  return grid(sides, n, (u, v) => {
    const i = Math.round(v * n);
    const d = norm(sub(path[Math.min(i + 1, n)], path[Math.max(i - 1, 0)]));
    const side = norm(cross(d, Math.abs(d[1]) > 0.9 ? [1, 0, 0] : [0, 1, 0]));
    const up = cross(side, d), a = u * Math.PI * 2, r = radius(v);
    return add(path[i], add(scale(side, Math.cos(a) * r), scale(up, Math.sin(a) * r)));
  });
}

/** Lumpy blob: pistachio pieces, crumbs, brownie chunks. */
export function chunk(seed: number, detail = 7, jitter = 0.45): Geo {
  const r = rng(seed), k: number[] = [];
  for (let i = 0; i < (detail + 1) * (detail + 1); i++) k.push(1 - jitter / 2 + r() * jitter);
  return grid(detail, detail, (u, v) => {
    const i = Math.round(u * detail) % detail, j = Math.round(v * detail);
    const rad = j === 0 || j === detail ? 1 : k[j * (detail + 1) + i];
    const a = u * Math.PI * 2, b = v * Math.PI;
    return [rad * Math.sin(b) * Math.cos(a), -rad * Math.cos(b), -rad * Math.sin(b) * Math.sin(a)];
  });
}

export function box(w: number, h: number, d: number): Geo {
  const g = empty();
  const faces: [V3, V3, V3][] = [
    [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [-1, 0, 0], [0, 1, 0]],
    [[1, 0, 0], [0, 0, -1], [0, 1, 0]], [[-1, 0, 0], [0, 0, 1], [0, 1, 0]],
    [[0, 1, 0], [1, 0, 0], [0, 0, -1]], [[0, -1, 0], [1, 0, 0], [0, 0, 1]],
  ];
  const h3: V3 = [w / 2, h / 2, d / 2];
  faces.forEach(([n, a, b]) => {
    const o = g.pos.length / 3;
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(([s, t]) => {
      g.pos.push(...[0, 1, 2].map((i) => (n[i] + a[i] * s + b[i] * t) * h3[i]));
      g.nrm.push(...n); g.uv.push((s + 1) / 2, (1 - t) / 2);
    });
    g.idx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  return g;
}

/** Flat convex polygon in the XZ plane, used for box panels. */
export function poly(points: [number, number][]): Geo {
  const g = empty();
  points.forEach(([x, z]) => { g.pos.push(x, 0, z); g.nrm.push(0, 1, 0); g.uv.push(x, z); });
  for (let i = 1; i < points.length - 1; i++) g.idx.push(0, i, i + 1);
  return g;
}

/** Bake many transformed copies into one mesh (one draw call). */
export function merge(parts: { geo: Geo; m: M4 }[]): Geo {
  const g = empty();
  for (const { geo, m } of parts) {
    const o = g.pos.length / 3;
    for (let i = 0; i < geo.pos.length; i += 3) {
      const [x, y, z] = [geo.pos[i], geo.pos[i + 1], geo.pos[i + 2]];
      for (let r = 0; r < 3; r++) g.pos.push(m[r] * x + m[4 + r] * y + m[8 + r] * z + m[12 + r]);
      const [a, b, c] = [geo.nrm[i], geo.nrm[i + 1], geo.nrm[i + 2]];
      g.nrm.push(...norm([0, 1, 2].map((r) => m[r] * a + m[4 + r] * b + m[8 + r] * c) as V3));
    }
    g.uv.push(...geo.uv);
    for (const i of geo.idx) g.idx.push(i + o);
  }
  return g;
}
