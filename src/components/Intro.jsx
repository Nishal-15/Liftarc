import React, { useEffect, useState, useCallback } from 'react';
import { company } from '../data/site';
import { session, prefersReducedMotion } from '../lib/utils';
import './intro.css';

const SEEN_KEY = 'liftarc-intro-seen';
/**
 * true  = the intro plays on every page load (current setting).
 * false = it plays once per browser session (add ?intro to the URL to replay).
 */
const PLAY_EVERY_VISIT = true;
const DURATION = 2700; // ms, must match the CSS timeline in intro.css
const EXIT = 400;      // ms fade-out when skipped

// Sparks thrown off when the arc finishes its pass (dx, dy in px)
const SPARKS = [
  [60, -90], [110, -40], [130, 30], [80, 100], [20, -120],
  [150, -80], [170, 60], [40, 130], [120, 120], [190, -10],
];

/**
 * Cinematic, welding-themed logo intro (Netflix-style):
 *  1. black screen, an arc ignites at the centre
 *  2. a bright arc edge sweeps left → right and reveals the logo, throwing sparks
 *  3. logo holds with a cyan glow
 *  4. logo zooms through the camera and the site appears
 * Plays on every page load, or once per session (see PLAY_EVERY_VISIT).
 * Has a Skip button and Escape key; never plays under prefers-reduced-motion.
 * All animation is CSS transform/opacity.
 */
export default function Intro() {
  const [state, setState] = useState(() => {
    if (prefersReducedMotion()) return 'off';
    const forced = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('intro');
    return PLAY_EVERY_VISIT || forced || !session.get(SEEN_KEY) ? 'playing' : 'off';
  });

  const finish = useCallback(() => setState('off'), []);
  const skip = useCallback(() => {
    setState('leaving');
    window.setTimeout(finish, EXIT);
  }, [finish]);

  useEffect(() => {
    if (state !== 'playing') return undefined;
    session.set(SEEN_KEY, '1');
    document.documentElement.style.overflow = 'hidden';
    const t = window.setTimeout(finish, DURATION);
    const onKey = (e) => e.key === 'Escape' && skip();
    window.addEventListener('keydown', onKey);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (state === 'off') {
      document.documentElement.style.overflow = '';
      // Tell the page the intro is over (the hero numbers start counting now)
      window.__liftarcIntroDone = true;
      window.dispatchEvent(new Event('liftarc:intro-done'));
    }
  }, [state]);

  if (state === 'off') return null;

  return (
    <div className={`intro ${state === 'leaving' ? 'intro--leaving' : ''}`} role="presentation">
      <div className="intro__stage">
        <span className="intro__ignite" aria-hidden="true" />
        <span className="intro__flash" aria-hidden="true" />
        <div className="intro__logo">
          <img src={company.logo} width={company.logoWidth} height={company.logoHeight} alt={company.name} />
          {/* Cover slides away to reveal the logo; its leading edge is the arc */}
          <span className="intro__cover" aria-hidden="true">
            <span className="intro__arc" />
          </span>
        </div>
        <span className="intro__flare" aria-hidden="true" />
        {SPARKS.map(([dx, dy], i) => (
          <span
            key={i}
            className="intro__spark"
            aria-hidden="true"
            style={{ '--dx': `${dx}px`, '--dy': `${dy}px`, animationDelay: `${1.12 + i * 0.015}s` }}
          />
        ))}
      </div>
      <button type="button" className="intro__skip" onClick={skip}>
        Skip intro
      </button>
    </div>
  );
}
