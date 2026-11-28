/** sessionStorage can throw (private mode, blocked storage), so wrap every access. */
export const session = {
  get(key) {
    try { return window.sessionStorage.getItem(key); } catch { return null; }
  },
  set(key, value) {
    try { window.sessionStorage.setItem(key, value); } catch { /* ignore */ }
  },
};

/** True when the visitor asked the OS for reduced motion (read once, synchronously). */
export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/** Shared fade-up animation for section content (opacity + transform only). */
export const reveal = {
  initial: { opacity: 0, y: 32 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: '0px 0px -12% 0px' },
  transition: { duration: 0.8, ease: [0.16, 1, 0.3, 1] },
};

/** Two-digit index: 1 → "01" */
export const pad2 = (n) => String(n).padStart(2, '0');
