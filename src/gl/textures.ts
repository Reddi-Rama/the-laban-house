import { rng } from './math';
import logoWhite from '../assets/logo-white.png';
import logoBlue from '../assets/logo-blue.png';

export type Art = { white: HTMLImageElement; blue: HTMLImageElement };
const load = (src: string) => new Promise<HTMLImageElement>((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
let art: Promise<Art> | null = null;
export const loadArt = () => (art ??= Promise.all([load(logoWhite), load(logoBlue)]).then(([white, blue]) => ({ white, blue })));

function canvas(w: number, h: number, draw: (x: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d')!); return c;
}
/** the organic pebble shape behind the logo */
function blob(x: CanvasRenderingContext2D, cx: number, cy: number, w: number, h: number, fill: string) {
  x.fillStyle = fill; x.beginPath(); x.moveTo(cx - w * 0.5, cy - h * 0.22);
  x.bezierCurveTo(cx - w * 0.45, cy - h * 0.58, cx + w * 0.48, cy - h * 0.56, cx + w * 0.5, cy - h * 0.1);
  x.bezierCurveTo(cx + w * 0.52, cy + h * 0.22, cx + w * 0.15, cy + h * 0.55, cx - w * 0.06, cy + h * 0.5);
  x.bezierCurveTo(cx - w * 0.3, cy + h * 0.42, cx - w * 0.54, cy + h * 0.05, cx - w * 0.5, cy - h * 0.22);
  x.fill();
}
export function badge(a: Art, fill: string, ink: 'white' | 'blue') {
  return canvas(512, 420, (x) => {
    blob(x, 256, 210, 500, 410, fill);
    const i = a[ink], w = 370, h = (w * i.height) / i.width; x.drawImage(i, 256 - w / 2, 200 - h / 2, w, h);
  });
}
export function bowlLabel(a: Art) {
  return canvas(2048, 320, (x) => {
    x.fillStyle = '#0646c8'; x.fillRect(0, 0, 2048, 320);
    blob(x, 1024, 152, 330, 240, '#f4f7ff');
    const i = a.blue, w = 236, h = (w * i.height) / i.width; x.drawImage(i, 1024 - w / 2, 146 - h / 2, w, h);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.font = '700 44px "Fredoka", "Arial Rounded MT Bold", sans-serif';
    for (const cx of [420, 1628]) ['RICH CREAMY DREAMY', 'TASTE THE HAPPINESS', 'THAT IS THE LABAN HOUSE'].forEach((t, k) => x.fillText(t, cx, 108 + k * 66));
  });
}
function speckle(x: CanvasRenderingContext2D, n: number, seed: number, colors: string[], r0: number, r1: number, w = 1024) {
  const r = rng(seed);
  for (let i = 0; i < n; i++) {
    x.fillStyle = colors[Math.floor(r() * colors.length)]; x.beginPath();
    x.arc(r() * w, r() * w, r0 + r() * (r1 - r0), 0, 7); x.fill();
  }
}
/** top of the dessert: cream at the back-left, chocolate at the front-right */
export function creamTop() {
  return canvas(1024, 1024, (x) => {
    x.fillStyle = '#f8e7ae'; x.fillRect(0, 0, 1024, 1024);
    speckle(x, 500, 3, ['#fff2c8', '#efd891'], 3, 14);
    const shape = () => { x.beginPath(); x.moveTo(-20, 900); x.bezierCurveTo(300, 640, 420, 700, 560, 480); x.bezierCurveTo(680, 300, 860, 330, 1044, 80); x.lineTo(1044, 1044); x.lineTo(-20, 1044); x.closePath(); };
    x.save(); x.shadowColor = '#7a4a1c'; x.shadowBlur = 36; x.fillStyle = '#54260f'; shape(); x.fill(); x.restore();
    x.save(); shape(); x.clip();
    const r = rng(9); x.lineCap = 'round';
    for (let i = 0; i < 260; i++) {
      const cx = r() * 1024, cy = r() * 1024, rad = 20 + r() * 60, a = r() * 6;
      x.strokeStyle = r() > 0.5 ? 'rgba(146,82,38,.45)' : 'rgba(38,15,4,.4)'; x.lineWidth = 6 + r() * 14;
      x.beginPath(); x.arc(cx, cy, rad, a, a + 1.6); x.stroke();
    }
    x.restore();
    speckle(x, 260, 11, ['#a9b34a', '#d9c98a', '#c79a52'], 1.5, 4.5);
  });
}
export function strawberry() {
  return canvas(256, 256, (x) => {
    const g = x.createRadialGradient(128, 128, 6, 128, 128, 124);
    g.addColorStop(0, '#ffd9cf'); g.addColorStop(0.3, '#ff8d80'); g.addColorStop(0.55, '#ef3238'); g.addColorStop(0.9, '#c5101f'); g.addColorStop(1, '#9d0815');
    x.fillStyle = g; x.fillRect(0, 0, 256, 256);
    const r = rng(5); x.strokeStyle = 'rgba(255,225,215,.7)'; x.lineCap = 'round';
    for (let i = 0; i < 34; i++) { const a = (i / 34) * 6.283; x.lineWidth = 2 + r() * 3; x.beginPath(); x.moveTo(128 + Math.cos(a) * 14, 128 + Math.sin(a) * 18); x.lineTo(128 + Math.cos(a) * (52 + r() * 28), 128 + Math.sin(a) * (52 + r() * 28)); x.stroke(); }
    for (let i = 0; i < 46; i++) { const a = r() * 6.283, d = 92 + r() * 24; x.fillStyle = '#f3c85a'; x.beginPath(); x.ellipse(128 + Math.cos(a) * d, 128 + Math.sin(a) * d, 2.2, 3.4, a, 0, 7); x.fill(); }
  });
}
export function cakeCrumb() {
  return canvas(512, 512, (x) => {
    x.fillStyle = '#f0b51e'; x.fillRect(0, 0, 512, 512);
    speckle(x, 3500, 21, ['#ffd84a', '#f8c52c', '#d9940c', '#ffe27a'], 1, 4, 512);
  });
}
export function swirl(base: string, streak: string, seed: number) {
  return canvas(512, 512, (x) => {
    x.fillStyle = base; x.fillRect(0, 0, 512, 512);
    const r = rng(seed); x.strokeStyle = streak; x.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const px = r() * 512; x.lineWidth = 5 + r() * 22; x.beginPath(); x.moveTo(px, -10);
      x.bezierCurveTo(px + 90 - r() * 180, 150, px + 90 - r() * 180, 330, px + 60 - r() * 120, 520); x.stroke();
    }
    speckle(x, 160, seed + 2, ['rgba(255,255,255,.55)'], 1, 2.6, 512);
  });
}
