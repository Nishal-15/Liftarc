import React, { useEffect } from 'react';
import Projects from './Projects';
import Services from './Services';
import About from './About';
import Industries from './Industries';
import Process from './Process';
import Faq from './Faq';
import Contact from './Contact';

/**
 * Everything below the hero, loaded as a separate JavaScript chunk so the first
 * screen renders sooner. When it mounts it tells the navbar (to track sections)
 * and honours a #hash in the URL (e.g. a shared link to #contact).
 */
export default function BelowFold() {
  useEffect(() => {
    window.dispatchEvent(new Event('liftarc:sections-ready'));
    const { hash } = window.location;
    if (hash && hash.length > 1) {
      const target = document.querySelector(hash);
      if (target) requestAnimationFrame(() => target.scrollIntoView());
    }
  }, []);

  // Same order as the navbar: Home → About → Services → Products → Testimonials → Contact.
  // "How we work" (Process) belongs with Services.
  return (
    <>
      <About />
      <Services />
      <Process />
      <Projects />{/* #products */}
      <Industries />{/* #testimonials */}
      <Faq />
      <Contact />
    </>
  );
}
