import React, { useEffect, useRef, useState } from 'react';

const START_EVENTS = ['scroll', 'pointermove', 'pointerdown', 'touchstart', 'keydown', 'wheel'];
const FALLBACK_MS = 3500; // start anyway after this long (the intro covers the first 2.7s)

/**
 * React wrapper for the 3D mask machine.
 * three.js is downloaded and set up only after the page is interactive: on the
 * visitor's first scroll/touch/mouse move, or after FALLBACK_MS. Setup itself
 * is split across frames. If WebGL is unavailable the area simply stays empty.
 */
export default function MachineCanvas({ progress, reduced }) {
  const ref = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    let api;
    let cancelled = false;
    let started = false;

    const start = () => {
      if (started) return;
      started = true;
      cleanupTriggers();
      import('./maskMachine.js')
        .then(({ createMaskMachine }) => {
          if (cancelled || !ref.current) return null;
          return createMaskMachine(ref.current, () => progress.get(), {
            reduced,
            isCancelled: () => cancelled,
            onReady: () => !cancelled && setReady(true),
          });
        })
        .then((a) => {
          api = a;
          if (cancelled) api?.dispose();
        })
        .catch(() => { /* no WebGL: leave the area empty */ });
    };

    const timer = window.setTimeout(start, FALLBACK_MS);
    START_EVENTS.forEach((e) => window.addEventListener(e, start, { passive: true, once: true }));
    function cleanupTriggers() {
      window.clearTimeout(timer);
      START_EVENTS.forEach((e) => window.removeEventListener(e, start));
    }

    return () => {
      cancelled = true;
      cleanupTriggers();
      api?.dispose();
    };
  }, [progress, reduced]);

  return (
    <div className="machine-wrap">
      <canvas ref={ref} className={`machine-canvas ${ready ? 'is-ready' : ''}`} aria-hidden="true" />
    </div>
  );
}
