import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  m, animate, useScroll, useSpring, useTransform, useMotionValue,
  useMotionValueEvent, useReducedMotion,
} from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { hero, stats } from '../data/site';
import { pad2 } from '../lib/utils';
import './hero.css';

// three.js scene, loaded as its own chunk
const MachineCanvas = lazy(() => import('./machine/MachineCanvas'));

/**
 * Number that counts up once when the site opens: it starts as soon as the
 * intro finishes (or immediately if there is no intro) and is independent of
 * scrolling. Reduced motion shows the final value straight away.
 */
function OpenNumber({ from = 0, value, plain, delay = 0 }) {
  const reduce = useReducedMotion();
  const v = useMotionValue(reduce ? value : from);
  const text = useTransform(v, (x) => (plain ? String(Math.round(x)) : Math.round(x).toLocaleString('en-IN')));

  useEffect(() => {
    if (reduce) return undefined;
    let controls;
    const run = () => { controls = animate(v, value, { duration: 2, delay, ease: [0.16, 1, 0.3, 1] }); };
    if (window.__liftarcIntroDone) run();
    else window.addEventListener('liftarc:intro-done', run, { once: true });
    return () => {
      window.removeEventListener('liftarc:intro-done', run);
      controls?.stop();
    };
  }, [reduce, v, value, delay]);

  return <m.span>{text}</m.span>;
}

/**
 * One build-stage headline. Fades/slides in when its stage starts and out when
 * the next begins (opacity + transform only). Reduced motion: last stage only.
 */
function StageText({ p, i, phase, reduce }) {
  const phases = hero.phases;
  const start = phase.at;
  const end = i < phases.length - 1 ? phases[i + 1].at : 1.01;
  const f = 0.035; // fade length
  const first = i === 0;
  const last = i === phases.length - 1;
  const opacity = useTransform(
    p,
    [start - f, start + f, end - f, end + f],
    [first ? 1 : 0, 1, 1, last ? 1 : 0],
  );
  const y = useTransform(p, [start - f, start + f, end - f, end + f], [first ? 0 : 24, 0, 0, last ? 0 : -24]);
  if (reduce && !last) return null;

  return (
    <m.div className="stage" style={reduce ? undefined : { opacity, y }} aria-hidden="true">
      <span className="stage__n">{pad2(i + 1)}</span>
      <div>
        <p className="stage__title">{phase.title}</p>
        {phase.cta ? (
          <a href="#contact" className="stage__text stage__cta" tabIndex={-1}>
            {phase.text} <ArrowRight size={16} aria-hidden="true" />
          </a>
        ) : (
          <p className="stage__text">{phase.text}</p>
        )}
      </div>
    </m.div>
  );
}

/*
 * Hero: clean corporate stage (light grid background) on a tall,
 * sticky stage. Scrolling through it builds the mask making machine from a
 * blueprint to a running line, and the key numbers count up.
 */
export default function Hero() {
  const ref = useRef(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end end'] });
  const smoothP = useSpring(scrollYProgress, { stiffness: 120, damping: 28, mass: 0.4 });
  const still = useMotionValue(1);
  const p = reduce ? still : smoothP;

  const bar = useTransform(p, [0, 1], [0, 1]);
  const hint = useTransform(p, [0, 0.04], [1, 0]);

  const [phase, setPhase] = useState(reduce ? hero.phases.length - 1 : 0);
  useMotionValueEvent(p, 'change', (v) => {
    let i = 0;
    hero.phases.forEach((ph, k) => { if (v >= ph.at) i = k; });
    if (i !== phase) setPhase(i);
  });

  return (
    <section id="home" ref={ref} className={`hero ${reduce ? 'hero--static' : ''}`} aria-labelledby="hero-title">
      <div className="hero__stage">
        {/* Light engineering-grid background (CSS only) */}
        <div className="hero__grid-bg" aria-hidden="true" />

        <div className="container hero__grid">
          {/* ── Copy (renders immediately for a fast first paint) ── */}
          <div className="hero__copy">
            <p className="hero__tagline">{hero.tagline}</p>
            <h1 id="hero-title" className="hero__title">
              {hero.title.map((line, i) => (
                <span className={`hero__line ${i === hero.accentLine ? 'accent' : ''}`} key={line}>{line}</span>
              ))}
            </h1>
            <p className="hero__sub">{hero.subtext}</p>
            <div className="hero__ctas">
              <a href="#contact" className="btn btn--primary btn--lg">
                Get a Quote <ArrowRight size={18} aria-hidden="true" />
              </a>
              <a href="#products" className="btn btn--outline btn--lg">Our products</a>
            </div>

            {/* Key numbers: count up once when the site opens */}
            <dl className="hero__stats">
              {stats.filter((s) => s.verified).map((s, i) => (
                <div key={s.label} className="hero__stat">
                  <dt className="hero__stat-label">{s.label}</dt>
                  <dd className="hero__stat-value">
                    <OpenNumber from={s.from} value={s.value} plain={s.plain} delay={0.15 * i} />
                    {s.suffix && <span className="accent">{s.suffix}</span>}
                  </dd>
                </div>
              ))}
            </dl>
          </div>

          {/* ── 3D machine build ── */}
          <div className="hero__visual">
            {/* Fallback holds the same space, so nothing moves when the 3D chunk arrives */}
            <Suspense fallback={<div className="machine-wrap" />}>
              <MachineCanvas progress={p} reduced={!!reduce} />
            </Suspense>
            {/* Build-stage story: one large headline per stage (AVIR-style) */}
            <div className="stages">
              <p className="stages__machine">{hero.machine.name} · <span>{hero.machine.note}</span></p>
              <div className="stages__track" aria-live="polite">
                {hero.phases.map((ph, i) => (
                  <StageText key={ph.label} p={p} i={i} phase={ph} reduce={!!reduce} />
                ))}
                <span className="visually-hidden">Stage {phase + 1} of {hero.phases.length}: {hero.phases[phase].title}</span>
              </div>
              <span className="stages__bar" aria-hidden="true"><m.i style={{ scaleX: bar }} /></span>
            </div>
          </div>
        </div>

        {!reduce && (
          <m.div className="hero__hint" style={{ opacity: hint }} aria-hidden="true">
            <span>Scroll to build</span>
            <i />
          </m.div>
        )}
      </div>
    </section>
  );
}
