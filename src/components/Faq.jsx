import React from 'react';
import { m } from 'framer-motion';
import { Plus } from 'lucide-react';
import { faqs } from '../data/site';
import { reveal } from '../lib/utils';
import './faq.css';

/**
 * Frequently asked questions. Uses native <details>/<summary>, so it works
 * with keyboard and screen readers and without JavaScript. The same Q&A is
 * published as FAQPage structured data (scripts/seo-plugin.mjs), which helps
 * Google and AI assistants answer questions about Lift Arc.
 */
export default function Faq() {
  return (
    <section id="faq" className="section faq" aria-labelledby="faq-title">
      <div className="container faq__grid">
        <m.div className="section-head" {...reveal}>
          <p className="label">FAQ</p>
          <h2 id="faq-title">Questions, <span className="accent">answered</span></h2>
          <p>Quick answers about our work, location and how to get a quote.</p>
        </m.div>

        <m.div className="faq__list" {...reveal}>
          {faqs.map((f, i) => (
            <details key={f.q} className="faq__item" open={i === 0}>
              <summary>
                <span>{f.q}</span>
                <Plus size={20} aria-hidden="true" className="faq__icon" />
              </summary>
              <p>{f.a}</p>
            </details>
          ))}
        </m.div>
      </div>
    </section>
  );
}
