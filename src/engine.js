import Lenis from 'lenis';

export const clamp = (v, min = 0, max = 1) => Math.min(max, Math.max(min, v));
export const range = (v, a, b) => clamp((v - a) / (b - a));
export const easeOutCubic = (t) => 1 - (1 - t) ** 3;
export const smoothstep = (t) => t * t * (3 - 2 * t);

const subscribers = new Set();
let lenis = null;

/** One requestAnimationFrame loop for the whole page: Lenis first, then every scroll-driven section. */
export function startScroll() {
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduced) lenis = new Lenis({ lerp: 0.09, smoothWheel: true, wheelMultiplier: 0.9 });
  const loop = (time) => {
    lenis?.raf(time);
    subscribers.forEach((fn) => fn(time));
    requestAnimationFrame(loop);
  };
  requestAnimationFrame(loop);
}

export function onFrame(fn) {
  subscribers.add(fn);
  return () => subscribers.delete(fn);
}

/** Calls render(p) for a tall section with a sticky child, only while it is on screen and when p moved. */
export function drive(section, render) {
  let last = -1;
  return onFrame(() => {
    const rect = section.getBoundingClientRect();
    const vh = window.innerHeight;
    if (rect.bottom < 0 || rect.top > vh) return;
    const p = clamp(-rect.top / Math.max(1, rect.height - vh));
    if (Math.abs(p - last) < 0.00005) return;
    last = p;
    render(p);
  });
}

export function scrollToTarget(hash) {
  const target = document.querySelector(hash);
  if (!target) return;
  if (lenis) lenis.scrollTo(target, { duration: 1.4, offset: -60 });
  else target.scrollIntoView();
}

/** [data-reveal] gets .is-in the first time it is seen. */
export function watchReveals(root = document) {
  if (!('IntersectionObserver' in window)) {
    root.querySelectorAll('[data-reveal]').forEach((el) => el.classList.add('is-in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const e of entries) {
        if (!e.isIntersecting) continue;
        e.target.classList.add('is-in');
        io.unobserve(e.target);
      }
    },
    { rootMargin: '0px 0px -10% 0px' },
  );
  const watch = () => root.querySelectorAll('[data-reveal]:not(.is-in)').forEach((el) => io.observe(el));
  watch();
  new MutationObserver(watch).observe(document.body, { childList: true, subtree: true });
  // Never leave content hidden if something goes wrong.
  setTimeout(() => root.querySelectorAll('[data-reveal]').forEach((el) => {
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight) el.classList.add('is-in');
  }), 2000);
}

/** Sizes a one-line wordmark to its container's width by measuring it. */
export function fitText(el) {
  const parent = el.parentElement;
  const PROBE = 100;
  const fit = () => {
    el.style.fontSize = `${PROBE}px`;
    const cs = getComputedStyle(parent);
    const available = parent.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    const natural = el.offsetWidth;
    if (natural > 0) el.style.fontSize = `${(PROBE * available) / natural}px`;
  };
  fit();
  document.fonts?.ready.then(fit);
  new ResizeObserver(fit).observe(parent);
}
