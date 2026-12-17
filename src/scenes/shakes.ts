import { grid, lathe, tube, chunk, box, merge } from '../gl/geo';
import { V3, clamp, lerp, span, trs, rng } from '../gl/math';
import { badge, swirl } from '../gl/textures';
import { SceneBuilder, orbit } from './types';

const H = 2.1;
const rad = (y: number) => lerp(0.5, 0.72, y / H);

export const shakeScene: SceneBuilder = (r, art) => {
  r.add(grid(1, 1, (u, v) => [(u - 0.5) * 18, -0.005, (v - 0.5) * 18]), { color: '#000000', catcher: 0.45 });
  const label = r.texture(badge(art, '#1782e6', 'white'));
  const flavours = [
    { x: -1.75, base: '#f6a9bb', streak: '#d92c4c', top: 'berry' },
    { x: 0, base: '#d99a52', streak: '#8a4a16', top: 'biscuit' },
    { x: 1.75, base: '#8d5330', streak: '#3d1a09', top: 'brownie' },
  ];
  const cups = flavours.map((c, i) => {
    const tex = r.texture(swirl(c.base, c.streak, 30 + i * 7));
    const liquid = r.add(lathe([[0, 0], [0, 0]]), { color: '#ffffff', map: tex, rough: 0.25, wrap: 0.35, coat: 0.25 });
    const stream = r.add(tube([[0, 0, 0], [0, 1, 0]], () => 0.1), { color: c.base, rough: 0.2, coat: 0.6, wrap: 0.3 });
    // whipped cream: a ridged spiral piped to a point
    const spiral = Array.from({ length: 220 }, (_, k) => {
      const t = k / 219, a = t * Math.PI * 7, d = 0.55 * (1 - t) ** 0.8;
      return [Math.sin(a) * d, H - 0.02 + t * 0.72, Math.cos(a) * d] as V3;
    });
    const whip = r.add(tube(spiral, (t) => 0.19 * (1 - t ** 3) + 0.015, 16), { color: '#fbf3e2', rough: 0.55, wrap: 0.5, bump: 0.12 });
    const sauce = r.add(tube(spiral.map((p, k) => [p[0] * 1.06, p[1] + 0.17 * (1 - (k / 219) ** 3) + 0.01, p[2] * 1.06] as V3).filter((_, k) => k > 20), (t) => 0.035 * (1 - t * 0.6), 8), { color: c.streak, rough: 0.15, coat: 0.8 });
    const rnd = rng(100 + i);
    const piece = c.top === 'berry' ? chunk(8, 14, 0.06) : c.top === 'biscuit' ? box(1.5, 2.1, 0.45) : box(1.5, 1.1, 1.2);
    const size = c.top === 'berry' ? 0.24 : 0.22;
    const topping = r.add(merge([{ geo: piece, m: trs([0, 0, 0], [0.2, 0.5, c.top === 'berry' ? 0 : 0.35], [size, size * (c.top === 'berry' ? 1.15 : 1), size]) }]),
      { color: c.top === 'berry' ? '#d5142a' : c.top === 'biscuit' ? '#b56b24' : '#3a1a0b', rough: c.top === 'berry' ? 0.22 : 0.7, coat: c.top === 'berry' ? 0.5 : 0, bump: c.top === 'berry' ? 0 : 0.5 });
    const sprinkle = r.add(merge(Array.from({ length: 60 }, () => {
      const t = rnd() * 0.7, a = rnd() * 6.283, d = 0.55 * (1 - t) ** 0.8 + 0.1, s = 0.018 + rnd() * 0.02;
      return { geo: chunk(4, 4, 0.5), m: trs([Math.sin(a) * d, H + 0.14 + t * 0.66, Math.cos(a) * d], [rnd() * 6, rnd() * 6, 0], [s, s, s]) };
    })), { color: c.streak, rough: 0.5 });
    const straw = r.add(tube([[0.2, 1.4, -0.1], [0.55, 3.5, -0.25]], () => 0.055, 16), { color: '#0a43c4', rough: 0.25, coat: 0.6 });
    const wall = r.add(lathe([[rad(0), 0], [rad(H / 2), H / 2], [rad(H), H]].map(([a, y]) => [a + 0.025, y] as [number, number])), { color: '#dfe9ff', alpha: 0.1, rough: 0.06, spec: 0.06 });
    const lip = r.add(lathe(Array.from({ length: 13 }, (_, k) => {
      const a = (k / 12) * 6.283; return [rad(H) + 0.035 + 0.03 * Math.cos(a), H + 0.03 * Math.sin(a)] as [number, number];
    })), { color: '#eef3ff', rough: 0.1, coat: 0.6 });
    const tag = r.add(lathe([[rad(1.6) + 0.04, 1.6], [rad(0.55) + 0.04, 0.55]], 40, -0.8, 0.8), { color: '#ffffff', map: label, cut: true, rough: 0.4 });
    return { ...c, liquid, stream, whip, sauce, topping, sprinkle, straw, wall, lip, tag, at: 0.06 + i * 0.13 };
  });

  return (f) => {
    const p = f.progress;
    const wide = f.aspect > 1.05;
    const gap = wide ? 1 : 0.86;
    cups.forEach((c) => {
      const fill = span(p, c.at, c.at + 0.22), y = 0.02 + fill * (H - 0.07);
      const x = c.x * gap, m = trs([x, 0, 0]);
      c.liquid.visible = fill > 0.002;
      const wave = (fill < 1 ? Math.sin(f.time * 8) * 0.012 : 0);
      c.liquid.set(lathe([[0, 0.02], [rad(0), 0.02], [rad(y / 2) - 0.004, y / 2], [rad(y) - 0.004, y], [rad(y) * 0.6, y + 0.03 + wave], [0, y + 0.02 - wave]], 64));
      const on = span(p, c.at - 0.03, c.at), off = span(p, c.at + 0.19, c.at + 0.23);
      c.stream.visible = on > 0 && off < 1;
      if (c.stream.visible) {
        const top = lerp(7, y, off), bot = lerp(7, y, on);
        c.stream.set(tube(Array.from({ length: 24 }, (_, i) => {
          const h = lerp(top, bot, i / 23); return [Math.sin(h * 2 - f.time * 5) * 0.03, h, 0] as V3;
        }), (t) => 0.09 + 0.015 * Math.sin(t * 15 - f.time * 12), 12));
      }
      const whip = span(p, c.at + 0.23, c.at + 0.34);
      c.whip.visible = c.sauce.visible = whip > 0;
      c.whip.count = Math.floor(c.whip.total * whip);
      c.sauce.count = Math.floor(c.sauce.total * span(p, c.at + 0.3, c.at + 0.4));
      const drop = clamp((p - c.at - 0.36) / 0.1);
      c.topping.visible = c.sprinkle.visible = c.straw.visible = drop > 0;
      const fall = (1 - drop * drop) * 2.5;
      c.topping.matrix = trs([x, H + 0.82 + fall, 0], [fall, fall * 2, 0]);
      c.sprinkle.matrix = c.straw.matrix = trs([x, fall, 0]);
      for (const mesh of [c.liquid, c.stream, c.whip, c.sauce, c.wall, c.lip, c.tag]) mesh.matrix = m;
    });
    const yaw = Math.sin(f.time * 0.25) * 0.08 + lerp(-0.35, 0.3, span(p, 0, 1));
    const cam = orbit(f, yaw, 0.2 + 0.1 * span(p, 0.6, 1), wide ? 11.2 : 9.8, [0, 1.7, 0]);
    cam.shift = wide ? [0.26, 0] : [0, 0.16];
    return cam;
  };
};
