import { grid, lathe, tube, chunk, merge, Geo } from '../gl/geo';
import { V3, clamp, lerp, span, trs, rng, add } from '../gl/math';
import { bowlLabel, creamTop, strawberry } from '../gl/textures';
import { SceneBuilder, orbit } from './types';

const TOP = 1.3;
const OUTER: [number, number][] = [[1.66, TOP], [1.60, 1.08], [1.52, 0.8], [1.43, 0.52], [1.31, 0.29], [1.14, 0.13], [0.92, 0.035], [0.6, 0.004], [0.02, 0.0]];
const INNER: [number, number][] = [[0.02, 0.09], [0.6, 0.1], [0.92, 0.14], [1.14, 0.24], [1.29, 0.42], [1.4, 0.66], [1.49, 0.93], [1.57, TOP]];
const radiusAt = (y: number) => {
  for (let i = 1; i < INNER.length; i++) if (y <= INNER[i][1]) {
    const [r0, y0] = INNER[i - 1], [r1, y1] = INNER[i];
    return lerp(r0, r1, clamp((y - y0) / (y1 - y0)));
  }
  return INNER[INNER.length - 1][0];
};
const FULL = 1.13;

function surface(y: number, ripple: number, time: number, texture: number): Geo {
  const R = radiusAt(y) - 0.004, full = span(y, 0.7, FULL);
  return grid(96, 40, (u, v) => {
    const a = u * Math.PI * 2, r = v * R, x = r * Math.sin(a), z = r * Math.cos(a);
    const edge = 1 - v ** 6;
    let h = edge * full * 0.045 * (Math.sin(x * 5.1 + Math.sin(z * 4.3) * 2) * Math.cos(z * 4.7 - x) + 0.5 * Math.sin((x + z) * 11)) * texture;
    h += edge * 0.07 * full * (1 - v * v);
    for (const px of [-0.55, 0.55]) {
      const d = Math.hypot(x - px, z);
      h += ripple * edge * 0.09 * Math.sin(d * 16 - time * 9) * Math.exp(-d * 2.2);
    }
    return [x, y + h, z];
  }, (_u, _v, p) => [p[0] / 3.1 + 0.5, p[2] / 3.1 + 0.5]);
}

/** strawberry slice: heart outline with a soft domed face */
function slice(): Geo {
  return grid(40, 14, (u, v) => {
    const a = u * Math.PI * 2, t = v * Math.PI, f = Math.sin(t);
    const tip = 1 + 0.2 * Math.max(0, Math.cos(a)) ** 6 - 0.13 * Math.max(0, -Math.cos(a)) ** 8;
    const k = Math.pow(f, 0.55) * tip;
    return [Math.sin(a) * k * 0.82, -Math.cos(t) * 0.24, Math.cos(a) * k];
  }, (_u, _v, p) => [p[0] / 2.1 + 0.5, p[2] / 2.4 + 0.5]);
}

const zigzag = (from: V3, to: V3, waves: number, amp: number, y: number): V3[] => {
  const dx = to[0] - from[0], dz = to[2] - from[2], l = Math.hypot(dx, dz);
  return Array.from({ length: 90 }, (_, i) => {
    const t = i / 89, w = Math.sin(t * Math.PI * waves + 0.8 * Math.sin(t * 7)) * amp * (0.75 + 0.3 * Math.sin(t * 13 + waves));
    return [from[0] + dx * t - (dz / l) * w, y, from[2] + dz * t + (dx / l) * w] as V3;
  });
};

export const bowlScene: SceneBuilder = (r, art) => {
  const label = r.texture(bowlLabel(art));
  const shell = lathe(OUTER, 128);
  for (let i = 0; i < shell.uv.length / 2; i++) shell.uv[i * 2 + 1] = (TOP - shell.pos[i * 3 + 1]) / TOP;
  const root = r.add(shell, { color: '#ffffff', map: label, rough: 0.32, coat: 0.12, env: 0.95 });
  const inner = r.add(lathe(INNER), { color: '#e9ebf2', rough: 0.4, coat: 0.1 });
  const rim = r.add(lathe(Array.from({ length: 17 }, (_, i) => {
    const a = (i / 16) * Math.PI * 2; return [1.625 + 0.078 * Math.cos(a), TOP + 0.02 + 0.065 * Math.sin(a)] as [number, number];
  })), { color: '#f7f8fc', rough: 0.3, coat: 0.2 });
  const floor = r.add(grid(1, 1, (u, v) => [(u - 0.5) * 16, -0.005, (v - 0.5) * 16]), { color: '#000000', catcher: 0.55 });
  void root; void inner; void rim; void floor;

  const creamTex = r.texture(creamTop());
  const cream = r.add(surface(0.2, 0, 0, 0), { color: '#ffffff', map: creamTex, rough: 0.3, wrap: 0.3, coat: 0.18, env: 0.85 });
  const plain = r.add(surface(0.2, 0, 0, 0), { color: '#f6e8bd', rough: 0.28, wrap: 0.35, coat: 0.3 });
  const streams = [
    { x: -0.55, mesh: r.add(tube([[0, 0, 0], [0, 1, 0]], () => 0.1), { color: '#f6e6b4', rough: 0.2, coat: 0.6, wrap: 0.4 }), at: 0.07 },
    { x: 0.55, mesh: r.add(tube([[0, 0, 0], [0, 1, 0]], () => 0.1), { color: '#5a2a11', rough: 0.2, coat: 0.7 }), at: 0.12 },
  ];

  const sy = FULL + 0.13;
  const drizzle = (path: V3[], color: string, rad: number) =>
    r.add(tube(path, (t) => rad * (0.55 + 0.45 * Math.sin(t * Math.PI) ** 0.3 + 0.12 * Math.sin(t * 41)), 8), { color, rough: 0.18, coat: 0.8 });
  const choc = [
    drizzle(zigzag([-1.15, 0, -0.35], [0.35, 0, -0.95], 9, 0.17, sy - 0.02), '#4a1f0b', 0.042),
    drizzle(zigzag([-0.2, 0, 0.8], [1.15, 0, -0.15], 9, 0.2, sy), '#4a1f0b', 0.045),
  ];
  const white = [
    drizzle(zigzag([0.0, 0, 0.98], [1.22, 0, 0.25], 6, 0.22, sy + 0.025), '#fff1cf', 0.036),
    drizzle(zigzag([-1.25, 0, 0.1], [-0.2, 0, -0.75], 6, 0.2, sy + 0.01), '#fff1cf', 0.034),
  ];

  const berryTex = r.texture(strawberry());
  const rnd = rng(41);
  const berries = Array.from({ length: 10 }, (_, i) => {
    const t = i / 9;
    const pos: V3 = [lerp(-1.12, 1.08, t) + (rnd() - 0.5) * 0.08, sy + 0.05 + (i % 2) * 0.035, lerp(0.56, -0.62, t) + Math.sin(t * 6) * 0.07];
    return {
      pos, at: 0.56 + i * 0.022, rot: [0.22 + rnd() * 0.2, 0.9 + rnd() * 0.5, -0.2 + rnd() * 0.3] as V3,
      mesh: r.add(slice(), { color: '#ffffff', map: berryTex, rough: 0.22, coat: 0.55, wrap: 0.25 }),
      glaze: r.add(tube([[-0.19, 0.063, -0.06], [-0.07, 0.08, 0.04], [0.06, 0.082, -0.03], [0.19, 0.062, 0.06]], (k) => 0.022 * (0.5 + Math.sin(k * 3.14) * 0.6), 8), { color: '#fff1cf', rough: 0.18, coat: 0.7 }),
    };
  });

  const nut = chunk(3, 6, 0.55);
  const nuts = Array.from({ length: 6 }, (_, g) => {
    const parts = [];
    for (let i = 0; i < 70; i++) {
      // scatter a band alongside the strawberry row
      const t = rnd(), off = (rnd() - 0.5) * 0.9 - 0.1;
      const x = lerp(-1.1, 1.0, t) + off * 0.45, z = lerp(0.5, -0.65, t) + off * 0.8, s = 0.014 + rnd() * rnd() * 0.05;
      if (Math.hypot(x, z) > 1.38) continue;
      parts.push({ geo: nut, m: trs([x, sy - 0.035 + rnd() * 0.03, z], [rnd() * 6, rnd() * 6, rnd() * 6], [s, s * 0.7, s]) });
    }
    return { at: 0.76 + g * 0.028, mesh: r.add(merge(parts), { color: ['#9aa83a', '#b8bd4e', '#7f8f2c', '#e2c98e', '#a3ae40', '#c9a15a'][g], rough: 0.5, wrap: 0.2 }) };
  });

  return (f) => {
    const p = f.progress, fill = span(p, 0.1, 0.46);
    const y = lerp(0.13, FULL, fill);
    const ripple = span(p, 0.08, 0.14) * (1 - span(p, 0.42, 0.52));
    const marble = span(p, 0.34, 0.5);
    plain.visible = p > 0.095 && marble < 1;
    cream.visible = marble > 0;
    if (plain.visible) plain.set(surface(y, ripple, f.time, 0.3));
    if (cream.visible) cream.set(surface(y + 0.002, ripple, f.time, 1));
    // the marbled top wipes in by growing over the plain milk
    cream.matrix = trs([0, 0, 0], [0, 0, 0], [lerp(0.05, 1, marble), 1, lerp(0.05, 1, marble)]);

    streams.forEach((s) => {
      const head = span(p, s.at - 0.05, s.at + 0.02), tail = span(p, 0.4, 0.47);
      s.mesh.visible = head > 0 && tail < 1;
      if (!s.mesh.visible) return;
      const top = lerp(7, y, tail), bot = lerp(7, y - 0.02, head);
      const path = Array.from({ length: 30 }, (_, i) => {
        const t = i / 29, h = lerp(top, bot, t);
        return [s.x + Math.sin(h * 2.3 - f.time * 5) * 0.025, h, Math.cos(h * 1.9 - f.time * 4) * 0.02] as V3;
      });
      s.mesh.set(tube(path, (t) => 0.085 + 0.018 * Math.sin(t * 17 - f.time * 11) + 0.11 * t ** 14, 14));
    });

    choc.forEach((m, i) => { m.visible = p > 0.48; m.count = Math.floor(m.total * span(p, 0.48 + i * 0.03, 0.56 + i * 0.03)); });
    white.forEach((m, i) => { m.visible = p > 0.53; m.count = Math.floor(m.total * span(p, 0.53 + i * 0.03, 0.62 + i * 0.03)); });

    berries.forEach((b) => {
      const t = clamp((p - b.at) / 0.09), fall = 1 - t * t;
      const bounce = t > 0.75 ? Math.sin(((t - 0.75) / 0.25) * Math.PI) * 0.09 : 0;
      b.mesh.visible = b.glaze.visible = t > 0;
      const at: V3 = add(b.pos, [0, (t < 0.75 ? fall * 3.4 : 0) + bounce, 0]);
      const rot: V3 = [b.rot[0] + fall * 2.4, b.rot[1] + fall * 3, b.rot[2]];
      b.mesh.matrix = trs(at, rot, [0.25, 0.25, 0.25]);
      b.glaze.matrix = trs(at, rot);
    });
    nuts.forEach((n) => {
      const t = clamp((p - n.at) / 0.08);
      n.mesh.visible = t > 0;
      n.mesh.matrix = trs([0, (1 - t * t) * 2.6, 0]);
    });

    const hero = 1 - span(p, 0, 0.2);
    const idle = Math.sin(f.time * 0.35) * 0.12 * hero;
    const yaw = idle - 0.45 * span(p, 0.3, 0.6) + 0.75 * span(p, 0.6, 1);
    const pitch = 0.48 + 0.27 * span(p, 0.05, 0.4) - 0.04 * span(p, 0.75, 1) + Math.sin(f.time * 0.5) * 0.008;
    const dist = 7.6 + 0.5 * span(p, 0.05, 0.2) - 1.5 * span(p, 0.5, 0.95);
    return orbit(f, yaw, pitch, dist, [0, 0.8 + 0.25 * span(p, 0.3, 0.8), 0]);
  };
};
