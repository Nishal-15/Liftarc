import React, { Suspense, lazy } from 'react';
import { LazyMotion, MotionConfig, domAnimation } from 'framer-motion';
import Intro from './components/Intro';
import Navbar from './components/Navbar';
import Hero from './components/Hero';

// Below-the-fold sections load as separate chunks so the first screen is fast.
const BelowFold = lazy(() => import('./components/BelowFold'));
const Footer = lazy(() => import('./components/Footer'));
const WhatsAppFab = lazy(() => import('./components/WhatsAppFab'));

/**
 * Page flow: intro → hero (scroll-driven conveyor build + key numbers)
 * → selected work → what we do → who we are → industries → process → contact.
 *
 * LazyMotion loads only the animation features we use (smaller bundle).
 * MotionConfig reducedMotion="user" turns off transform animations for
 * visitors who ask for reduced motion in their OS settings.
 */
export default function App() {
  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <a className="skip-link" href="#main">Skip to content</a>
        <Intro />
        <Navbar />
        <main id="main">
          <Hero />
          <Suspense fallback={<div style={{ minHeight: '100vh' }} />}>
            <BelowFold />
          </Suspense>
        </main>
        <Suspense fallback={null}>
          <Footer />
          <WhatsAppFab />
        </Suspense>
      </MotionConfig>
    </LazyMotion>
  );
}
