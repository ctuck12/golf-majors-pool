'use client';

import { useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';

// A pop-up header title that always stays on one line: it starts at `size` and shrinks the text
// until it fits the space left beside the GMP badge and close button (down to `min`).
export function FitTitle({ children, size = 17, min = 12 }: { children: ReactNode; size?: number; min?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [fontSize, setFontSize] = useState(size);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      let next = size;
      el.style.fontSize = `${next}px`;
      while (next > min && el.scrollWidth > el.clientWidth + 0.5) {
        next -= 0.5;
        el.style.fontSize = `${next}px`;
      }
      setFontSize(next);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    return () => observer.disconnect();
  }, [children, size, min]);

  return (
    <div ref={ref} style={{ flex: 1, minWidth: 0, color: '#fff', fontSize, fontWeight: 900, lineHeight: 1.2, whiteSpace: 'nowrap', overflow: 'hidden' }}>
      {children}
    </div>
  );
}

// Any single line of text (a button label, say) that must never wrap: it starts at `size` and
// shrinks until it fits the width it's given (down to `min`). Content sized in ems (like a
// tournament's tab lettering) shrinks with it. `contain: inline-size` keeps the long label from
// widening whatever holds it (the pop-up): it takes the width it's given, then shrinks to fit.
export function FitLine({ children, size = 14, min = 10, style }: { children: ReactNode; size?: number; min?: number; style?: CSSProperties }) {
  const ref = useRef<HTMLSpanElement>(null);
  const [fontSize, setFontSize] = useState(size);

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const fit = () => {
      let next = size;
      el.style.fontSize = `${next}px`;
      // Compare layout widths (offsetWidth/clientWidth), not on-screen rects: a pop-up that's scaled
      // down while it opens would otherwise throw the measurement off.
      const content = el.firstElementChild as HTMLElement | null;
      // A little room to spare: serif lettering can draw slightly past its own box.
      const tooWide = () => (content ? content.offsetWidth : el.scrollWidth) > el.clientWidth * 0.97;
      while (next > min && tooWide()) {
        next -= 0.25;
        el.style.fontSize = `${next}px`;
      }
      setFontSize(next);
    };
    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    // Refit when the content itself changes size (e.g. lettering that measures itself after the
    // first paint), not only when the space it's given changes.
    if (el.firstElementChild) observer.observe(el.firstElementChild);
    // Web fonts can arrive after the first fit and change the text's width.
    void document.fonts?.ready.then(fit);
    return () => observer.disconnect();
  }, [children, size, min]);

  return (
    <span ref={ref} style={{ display: 'block', width: '100%', minWidth: 0, contain: 'inline-size', whiteSpace: 'nowrap', overflow: 'hidden', fontSize, ...style }}>
      <span style={{ display: 'inline-block' }}>{children}</span>
    </span>
  );
}
