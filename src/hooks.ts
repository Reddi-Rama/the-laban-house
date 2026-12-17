import { useEffect, useRef } from 'react';
/** 0 when the section top reaches the screen top, 1 when its bottom reaches the screen bottom */
export function useScrollProgress<T extends HTMLElement>(onChange?: (p: number) => void) {
  const el = useRef<T>(null), value = useRef(0);
  useEffect(() => {
    const update = () => {
      const r = el.current!.getBoundingClientRect();
      value.current = Math.min(1, Math.max(0, -r.top / Math.max(r.height - innerHeight, 1)));
      onChange?.(value.current);
    };
    update();
    addEventListener('scroll', update, { passive: true }); addEventListener('resize', update);
    return () => { removeEventListener('scroll', update); removeEventListener('resize', update); };
  }, []);
  return [el, value] as const;
}
