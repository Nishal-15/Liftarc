import React from 'react';
import { clients, industries } from '../data/site';
import './industries.css';

/**
 * Marquee. Shows "Trusted by" with client names once verified names are added
 * to `clients` in src/data/site.js; until then shows "Industries we serve".
 * Pure CSS animation (transform only); stops under prefers-reduced-motion.
 */
export default function Industries() {
  const hasClients = clients.length > 0;
  const items = hasClients ? clients : industries;
  const title = hasClients ? 'Trusted by' : 'Industries we serve';

  return (
    <section id="testimonials" className="marquee-section" aria-labelledby="marquee-title">
      <div className="container">
        <h2 id="marquee-title" className="label marquee-section__title">{title}</h2>
      </div>
      <div className="marquee">
        <ul className="marquee__track">
          {items.map((t) => <li key={t}>{t}</li>)}
        </ul>
        {/* Duplicate for a seamless loop; hidden from screen readers */}
        <ul className="marquee__track" aria-hidden="true">
          {items.map((t) => <li key={t}>{t}</li>)}
        </ul>
      </div>
    </section>
  );
}
