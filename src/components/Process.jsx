import React from 'react';
import { m } from 'framer-motion';
import { process } from '../data/site';
import { reveal, pad2 } from '../lib/utils';
import './process.css';

/** Enquiry → Design → Fabrication → Inspection → Delivery */
export default function Process() {
  return (
    <section className="section process" aria-labelledby="process-title">
      <div className="container">
        <m.div className="section-head" {...reveal}>
          <p className="label">How we work</p>
          <h2 id="process-title">From enquiry to <span className="accent">delivery</span></h2>
        </m.div>

        <ol className="steps">
          {/* Line that draws across as the section enters (scaleX only) */}
          <m.span
            className="steps__line"
            aria-hidden="true"
            initial={{ scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, margin: '0px 0px -20% 0px' }}
            transition={{ duration: 1.4, ease: [0.16, 1, 0.3, 1] }}
          />
          {process.map((s, i) => (
            <m.li
              key={s.title}
              className="step"
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '0px 0px -20% 0px' }}
              transition={{ duration: 0.6, delay: 0.15 + i * 0.12 }}
            >
              <span className="step__dot" aria-hidden="true" />
              <span className="step__n">{pad2(i + 1)}</span>
              <h3 className="step__title">{s.title}</h3>
              <p className="step__desc">{s.desc}</p>
            </m.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
