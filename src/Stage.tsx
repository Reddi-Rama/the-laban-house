import { ReactNode, useEffect, useRef, useState } from 'react';
import { Renderer } from './gl/renderer';
import { loadArt } from './gl/textures';
import { SceneBuilder } from './scenes/types';
import { useScrollProgress } from './hooks';

export interface Chapter { from: number; to: number; kicker: string; title: string; text: string }

/** A tall section with a pinned 3D canvas; scrolling drives the timeline. */
export function Stage({ id, scene, chapters, length, theme, fallback, children }: {
  id: string; scene: SceneBuilder; chapters: Chapter[]; length: number; theme: string; fallback: string; children?: ReactNode;
}) {
  const [section, progress] = useScrollProgress<HTMLElement>();
  const canvas = useRef<HTMLCanvasElement>(null);
  const [failed, setFailed] = useState(false);
  const [active, setActive] = useState(0);
  const bar = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const cv = canvas.current!;
    let raf = 0, visible = false, dead = false, smooth = -1, px = 0, py = 0, tx = 0, ty = 0;
    let loop: ((t: number) => void) | null = null;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const move = (e: PointerEvent) => { if (e.pointerType === 'mouse') { tx = e.clientX / innerWidth - 0.5; ty = e.clientY / innerHeight - 0.5; } };
    addEventListener('pointermove', move);
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
      cancelAnimationFrame(raf);
      if (visible && loop) raf = requestAnimationFrame(loop);
    });
    loadArt().then(async (art) => {
      await Promise.race([document.fonts.load('700 44px Fredoka'), new Promise((ok) => setTimeout(ok, 1500))]).catch(() => {});
      if (dead) return;
      try {
        const r = new Renderer(cv);
        const frame = scene(r, art);
        let last = 0;
        loop = (t) => {
          const dt = Math.min((t - last) / 1000, 0.1); last = t;
          const target = progress.current;
          smooth = smooth < 0 || still ? target : smooth + (target - smooth) * (1 - Math.exp(-dt * 7));
          px += (tx - px) * 0.05; py += (ty - py) * 0.05;
          r.render(frame({ progress: smooth, time: still ? 0 : t / 1000, aspect: cv.clientWidth / Math.max(cv.clientHeight, 1), px, py }));
          if (bar.current) bar.current.style.transform = `scaleX(${smooth})`;
          const i = chapters.findIndex((c) => smooth >= c.from && smooth < c.to);
          setActive(i < 0 ? chapters.length - 1 : i);
          if (visible) raf = requestAnimationFrame(loop!);
        };
        io.observe(cv);
      } catch (e) { console.error(e); setFailed(true); }
    });
    return () => { dead = true; cancelAnimationFrame(raf); io.disconnect(); removeEventListener('pointermove', move); };
  }, [scene]);

  return (
    <section id={id} ref={section} className={`stage ${theme}`} style={{ height: `${length * 100}vh` }}>
      <div className="pin">
        <div className="beam" />
        {failed ? <img className="fallback" src={fallback} alt="" /> : <canvas ref={canvas} />}
        <div className="chapters">
          {chapters.map((c, i) => (
            <article key={c.title} className={i === active ? 'on' : ''}>
              <p className="kicker">{c.kicker}</p>
              <h2>{c.title}</h2>
              <p>{c.text}</p>
            </article>
          ))}
        </div>
        {children}
        <div className="timeline"><span ref={bar} /></div>
      </div>
    </section>
  );
}
