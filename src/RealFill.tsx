import { useRef } from 'react';
import { useScrollProgress } from './hooks';
import { clamp, lerp, span } from './gl/math';

/** The two real photographs share one camera angle, so the dessert can rise inside the real bowl. */
export function RealFill() {
  const pool = useRef<SVGEllipseElement>(null), full = useRef<SVGImageElement>(null);
  const s1 = useRef<SVGPathElement>(null), s2 = useRef<SVGPathElement>(null), num = useRef<HTMLElement>(null);
  const [section] = useScrollProgress<HTMLElement>((p) => {
    const f = span(p, 0.14, 0.72);
    const cy = lerp(545, 388, f), ry = lerp(0, 288, Math.pow(f, 0.7));
    pool.current?.setAttribute('cy', String(cy));
    pool.current?.setAttribute('rx', String(lerp(0, 478, Math.pow(f, 0.55))));
    pool.current?.setAttribute('ry', String(ry));
    full.current?.setAttribute('opacity', String(span(p, 0.7, 0.82)));
    [s1.current, s2.current].forEach((s, i) => {
      const head = clamp((p - 0.08 - i * 0.04) / 0.07), tail = clamp((p - 0.62) / 0.08);
      s?.setAttribute('stroke-dasharray', `0 ${tail * 100} ${Math.max(0, head - tail) * 100} 200`);
    });
    if (num.current) num.current.textContent = `${Math.round(f * 100)}%`;
  });
  return (
    <section ref={section} className="realfill" id="real">
      <div className="pin">
        <header>
          <p className="kicker">Our real bowl, our real dessert</p>
          <h2>Watch it fill <b ref={num}>0%</b></h2>
        </header>
        <svg viewBox="0 0 1338 1175" preserveAspectRatio="xMidYMid meet" role="img" aria-label="Chocolate Kinder dessert filling an empty The Laban House bowl">
          <defs>
            <filter id="liquid" x="-30%" y="-30%" width="160%" height="160%">
              <feTurbulence type="fractalNoise" baseFrequency=".012" numOctaves="2" seed="4" />
              <feDisplacementMap in="SourceGraphic" scale="55" xChannelSelector="R" yChannelSelector="G" />
              <feGaussianBlur stdDeviation="3" />
            </filter>
            <mask id="pool" maskUnits="userSpaceOnUse" x="0" y="0" width="1338" height="1175">
              <ellipse ref={pool} cx="660" cy="545" rx="0" ry="0" fill="#fff" filter="url(#liquid)" />
            </mask>
            <clipPath id="inside"><ellipse cx="659" cy="388" rx="456" ry="279" transform="rotate(-2 659 388)" /></clipPath>
          </defs>
          <image href="img/empty.jpg" width="1338" height="1175" />
          <g clipPath="url(#inside)"><image href="img/filled.jpg" width="1338" height="1175" mask="url(#pool)" /></g>
          <image ref={full} href="img/filled.jpg" width="1338" height="1175" opacity="0" />
          <path ref={s1} className="pourline" pathLength={100} d="M560 -20 C552 150 570 330 560 500" stroke="#f3dfa4" />
          <path ref={s2} className="pourline" pathLength={100} d="M770 -20 C778 160 762 340 772 500" stroke="#55260f" />
        </svg>
      </div>
    </section>
  );
}


