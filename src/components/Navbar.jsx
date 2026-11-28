import React, { useEffect, useState } from 'react';
import { m, useScroll, AnimatePresence } from 'framer-motion';
import { Menu, X, ArrowRight } from 'lucide-react';
import { company, nav } from '../data/site';
import './navbar.css';

/**
 * Fixed header. The logo is larger than before and drops the tagline
 * (uses /logo-mark.png). On scroll, the background fades in and the logo scales
 * down slightly; both use opacity/transform only, so nothing shifts.
 */
export default function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState('#home');
  const { scrollYProgress } = useScroll();

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 40);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Highlight the nav item of the section currently in view. Sections below the
  // hero load later (separate chunk), so observe again when they are ready.
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => entries.forEach((e) => e.isIntersecting && setActive(`#${e.target.id}`)),
      { rootMargin: '-45% 0px -50% 0px' },
    );
    const observeAll = () => nav.forEach((n) => {
      const el = document.querySelector(n.href);
      if (el) io.observe(el);
    });
    observeAll();
    window.addEventListener('liftarc:sections-ready', observeAll);
    return () => {
      window.removeEventListener('liftarc:sections-ready', observeAll);
      io.disconnect();
    };
  }, []);

  // Close the mobile menu with Escape; lock page scroll while it is open.
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e) => e.key === 'Escape' && setOpen(false);
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open]);

  return (
    <header className={`nav ${scrolled ? 'nav--scrolled' : ''} ${open ? 'nav--open' : ''}`}>
      <m.div className="nav__progress" style={{ scaleX: scrollYProgress }} aria-hidden="true" />
      <div className="container nav__inner">
        <a href="#home" className="nav__logo" aria-label={`${company.name}, back to top`}>
          <img src={company.logo} width={company.logoWidth} height={company.logoHeight} alt={company.name} />
        </a>

        <nav className="nav__links" aria-label="Main">
          {nav.map((link) => (
            <a
              key={link.href}
              href={link.href}
              className={`nav__link ${active === link.href ? 'is-active' : ''}`}
              aria-current={active === link.href ? 'true' : undefined}
            >
              {link.name}
            </a>
          ))}
          <a href="#contact" className="btn btn--primary btn--sm">Get a Quote</a>
        </nav>

        <button
          type="button"
          className="nav__toggle"
          aria-expanded={open}
          aria-controls="mobile-menu"
          aria-label={open ? 'Close menu' : 'Open menu'}
          onClick={() => setOpen((v) => !v)}
        >
          {open ? <X size={26} /> : <Menu size={26} />}
        </button>
      </div>

      <AnimatePresence>
        {open && (
          <m.nav
            id="mobile-menu"
            className="nav__mobile"
            aria-label="Mobile"
            initial={{ opacity: 0, y: -12 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -12 }}
            transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
          >
            <ul className="container">
              {nav.map((link) => (
                <li key={link.href}>
                  <a href={link.href} onClick={() => setOpen(false)}>
                    {link.name}
                    <ArrowRight size={18} aria-hidden="true" />
                  </a>
                </li>
              ))}
              <li>
                <a href="#contact" className="btn btn--primary btn--block" onClick={() => setOpen(false)}>
                  Get a Quote
                </a>
              </li>
            </ul>
          </m.nav>
        )}
      </AnimatePresence>
    </header>
  );
}
