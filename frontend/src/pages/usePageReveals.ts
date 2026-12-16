import { useLayoutEffect, useRef } from 'react';
import './reveals.css';

export function usePageReveals() {
  const root = useRef<HTMLDivElement>(null);

  useLayoutEffect(() => {
    const page = root.current;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!page || reduced.matches || !('IntersectionObserver' in window)) return;

    const observer = new IntersectionObserver((entries) => {
      // Only stagger items entering together in the same row.
      const rows = new Map<number, number>();
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const threshold = Math.min(entry.boundingClientRect.height * 0.15, window.innerHeight * 0.15);
        if (entry.intersectionRect.height < threshold && entry.boundingClientRect.top > 0) continue;
        const item = entry.target as HTMLElement;
        observer.unobserve(item);
        const top = Math.round(entry.boundingClientRect.top);
        const index = rows.get(top) ?? 0;
        rows.set(top, index + 1);
        item.style.setProperty('--reveal-delay', String(Math.min(index, 3) * 80) + 'ms');
        item.classList.remove('fr-pending');
        item.classList.add('fr-revealed');
      }
    }, { threshold: [0, 0.04, 0.08, 0.15] });

    const items = page.querySelectorAll('[data-reveal]');
    items.forEach(item => {
      if (item.getBoundingClientRect().height > window.innerHeight * 4) return;
      item.classList.add('fr-pending');
      observer.observe(item);
    });
    const stop = () => {
      observer.disconnect();
      items.forEach(item => item.classList.remove('fr-pending', 'fr-revealed'));
    };
    reduced.addEventListener('change', stop);
    return () => {
      stop();
      reduced.removeEventListener('change', stop);
    };
  }, []);

  return root;
}
