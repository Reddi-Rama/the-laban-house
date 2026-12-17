import { grid, tube, chunk, merge, poly, Geo } from '../gl/geo';
import { V3, clamp, lerp, span, trs, mul, rng } from '../gl/math';
import { cakeCrumb } from '../gl/textures';
import { SceneBuilder, orbit } from './types';
import { Mesh } from '../gl/renderer';

const RAD = 1.12, HGT = 0.98;
const domeAt = (th: number, phi: number, extra: number): V3 => {
  const s = Math.pow(Math.max(Math.sin(th), 0), 0.9);
  return [(RAD + extra) * s * Math.sin(phi), (HGT + extra) * Math.pow(Math.max(Math.cos(th), 0), 0.82) + 0.02, (RAD + extra) * s * Math.cos(phi)];
};
const DRIPS = [[-2.6, 0.5, 0.16], [-1.55, 0.72, 0.13], [-0.82, 0.62, 0.15], [-0.12, 0.3, 0.2], [0.62, 0.74, 0.14], [1.5, 0.55, 0.17], [2.45, 0.66, 0.15]];
function front(phi: number) {
  let t = 0.82 + 0.05 * Math.sin(phi * 5 + 1) + 0.03 * Math.sin(phi * 11);
  for (const [c, len, w] of DRIPS) {
    const d = Math.atan2(Math.sin(phi - c), Math.cos(phi - c));
    t += len * Math.exp(-Math.pow(d / w, 4));
  }
  return Math.min(t, Math.PI / 2);
}
function coating(p: number): Geo {
  return grid(180, 36, (u, v) => {
    const phi = u * Math.PI * 2 - Math.PI, max = front(phi);
    const th = v * Math.min(max, 1.75 * p * (0.6 + 0.4 * (max / 1.57)));
    // thick rounded lip where the chocolate stops
    const lip = v > 0.84 ? Math.sqrt(Math.max(0, 1 - ((v - 0.91) / 0.09) ** 2)) * 0.05 : 0;
    const edge = v > 0.91 ? lerp(-0.02, 0.085, Math.sqrt(Math.max(0, 1 - ((v - 0.91) / 0.09) ** 2))) : 0.085 + lip * 0.4;
    return domeAt(th, phi, edge);
  });
}

export const pourScene: SceneBuilder = (r) => {
  r.add(grid(1, 1, (u, v) => [(u - 0.5) * 18, -0.03, (v - 0.5) * 18]), { color: '#000000', catcher: 0.5 });
  const card = { color: '#fbbd08', rough: 0.42, spec: 0.03, coat: 0.06, env: 1.05 };
  const inside = { ...card, color: '#ffc814' };
  const H = 1.55, W = 1.08;
  r.add(poly([[-H, -H], [H, -H], [H, H], [-H, H]]), inside);

  // each side: a wall hinged on the base, plus a flap hinged on the wall (the four flaps are the lid)
  const paper = { color: '#fff3cf', rough: 0.6 };
  const trim = (pts: [number, number][]) => r.add(tube(pts.map(([x, z]) => [x, 0, z] as V3), () => 0.011, 6), paper);
  const sides = [0, 1, 2, 3].map((i) => ({
    yaw: (i * Math.PI) / 2,
    wall: r.add(poly([[-H, 0], [H, 0], [H, W], [-H, W]]), i % 2 ? card : inside),
    wing: r.add(poly([[-H, 0], [H, 0], [H * 0.5, H], [-H * 0.5, H]]), i % 2 ? inside : card),
    edge: trim([[-H, 0], [-H * 0.5, H], [H * 0.5, H], [H, 0]]),
  }));

  const crumbTex = r.texture(cakeCrumb());
  const bumpy = (th: number, phi: number) => 0.018 * Math.sin(th * 31 + phi * 7) * Math.sin(phi * 29 - th * 11);
  const dome = r.add(grid(120, 48, (u, v) => {
    const th = v * Math.PI / 2, phi = u * Math.PI * 2;
    return domeAt(th, phi, bumpy(th, phi) * Math.sin(th * 2));
  }, (u, v) => [u, v]), { color: '#ffffff', map: crumbTex, rough: 0.8, wrap: 0.35, bump: 0.55 });
  const rnd = rng(77), bit = chunk(5, 5, 0.7);
  const crumbs = r.add(merge(Array.from({ length: 1500 }, () => {
    const th = Math.acos(rnd() * 0.98), phi = rnd() * 6.283, s = 0.016 + rnd() * 0.022;
    return { geo: bit, m: trs(domeAt(th, phi, 0.006), [rnd() * 6, rnd() * 6, rnd() * 6], [s, s, s]) };
  })), { color: '#ffc72a', rough: 0.7, wrap: 0.4 });
  const loose = r.add(merge(Array.from({ length: 130 }, () => {
    const a = rnd() * 6.283, d = RAD + 0.02 + rnd() * rnd() * 0.3, s = 0.012 + rnd() * 0.018;
    return { geo: bit, m: trs([Math.sin(a) * d, 0.012, Math.cos(a) * d], [rnd(), rnd() * 6, rnd()], [s, s * 0.6, s]) };
  })), { color: '#f7bb1c', rough: 0.7, wrap: 0.3 });

  const sauce = { color: '#8a4318', rough: 0.14, coat: 0.95, spec: 0.05, env: 0.9 };
  const shell = r.add(coating(0.01), sauce);
  const stream = r.add(tube([[0, 0, 0], [0, 1, 0]], () => 0.05), sauce);
  const pools = [-0.82, 0.62, 2.45].map((phi) => {
    const m = r.add(grid(32, 8, (u, v) => {
      const a = u * 6.283, k = v * Math.PI / 2;
      return [Math.sin(k) * Math.cos(a) * 0.2, Math.cos(k) * 0.05, -Math.sin(k) * Math.sin(a) * 0.14];
    }), sauce);
    return { m, phi };
  });
  const place = (mesh: Mesh, yaw: number, local: Float32Array) => { mesh.matrix = mul(trs([0, 0, 0], [0, yaw, 0]), local); };
  let drawn = -1;

  return (f) => {
    const p = f.progress;
    const open = span(p, 0.04, 0.34);
    sides.forEach((s, i) => {
      const back = i === 2;
      // walls stand at 90deg when closed, then lie almost flat (the back one stays up)
      const a = lerp(Math.PI / 2, back ? Math.PI / 2 - 0.12 : 0.04, open);
      const hinge = trs([0, 0.005, H], [-a, 0, 0]);
      place(s.wall, s.yaw, hinge);
      // flaps: folded in over the dessert, then swung outward
      const b = lerp(Math.PI / 2 - 0.004 * i, back ? 0 : -0.42, open);
      const wing = mul(hinge, mul(trs([0, 0.004 * i, W], [-b, 0, 0]), trs([0, 0, 0], [0, 0, 0], [1, 1, back ? lerp(1, 0.32, open) : lerp(1, 0.62, open)])));
      place(s.wing, s.yaw, wing);
      place(s.edge, s.yaw, wing);
    });

    const pour = span(p, 0.36, 0.44), stop = span(p, 0.7, 0.78);
    const cover = clamp((p - 0.43) / 0.4);
    if (Math.abs(cover - drawn) > 0.002) { drawn = cover; shell.set(coating(Math.max(0.01, cover))); }
    shell.visible = cover > 0.005;
    stream.visible = pour > 0 && stop < 1;
    if (stream.visible) {
      const top = lerp(8, HGT + 0.1, stop), bot = lerp(8, HGT + 0.1, pour);
      stream.set(tube(Array.from({ length: 34 }, (_, i) => {
        const h = lerp(top, bot, i / 33), k = clamp((h - HGT) / 2);
        return [Math.sin(h * 3 - f.time * 6) * 0.03 * k, h, Math.cos(h * 2.3 - f.time * 5) * 0.025 * k] as V3;
      }), (t) => 0.048 + 0.008 * Math.sin(t * 23 - f.time * 13) + 0.13 * t ** 16, 14));
    }
    pools.forEach(({ m, phi }, i) => {
      const t = span(p, 0.76 + i * 0.04, 0.94 + i * 0.03);
      m.visible = t > 0;
      const d = RAD + 0.08;
      m.matrix = trs([Math.sin(phi) * d, 0.004, Math.cos(phi) * d], [0, phi, 0], [t, t, t]);
    });
    dome.visible = crumbs.visible = loose.visible = true;

    const yaw = lerp(0.75, -0.35, span(p, 0, 0.45)) + 0.9 * span(p, 0.6, 1) + Math.sin(f.time * 0.3) * 0.04;
    const pitch = lerp(0.72, 0.46, span(p, 0.3, 0.55)) + 0.08 * span(p, 0.8, 1);
    const dist = lerp(10.6, 13.2, span(p, 0.08, 0.34)) - 1.3 * span(p, 0.55, 0.92);
    const cam = orbit(f, yaw, pitch, dist, [0, 0.75, 0]);
    if (cam.shift && cam.shift[0]) cam.shift = [0.42, 0];
    return cam;
  };
};
