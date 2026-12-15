'use client';

import { useEffect } from 'react';

// Escape closes the pop-up on top, on a computer. Every pop-up closes when its dimmed backdrop is
// tapped, so Escape taps the backdrop: the top-most full-screen fixed layer under the corner of the
// window. With no pop-up open there's no such layer, and nothing happens. Pop-ups that handle
// Escape themselves (the how-to video) call preventDefault, so this leaves them alone.
export function useEscapeClosesPopups() {
  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.defaultPrevented) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      for (const el of document.elementsFromPoint(3, h - 3)) {
        if (!(el instanceof HTMLElement)) continue;
        const style = getComputedStyle(el);
        if (style.position !== 'fixed') continue;
        const r = el.getBoundingClientRect();
        if (r.left > 1 || r.top > 1 || r.width < w - 2 || r.height < h - 2) continue;
        el.click();
        event.preventDefault();
        return;
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);
}
