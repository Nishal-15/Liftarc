import React from 'react';
import { m } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { services } from '../data/site';
import { reveal, pad2 } from '../lib/utils';
import './services.css';

/** What we do: numbered service rows. */
export default function Services() {
  return (
    <section id="services" className="section section--alt services" aria-labelledby="services-title">
      <div className="container">
        <m.div className="section-head" {...reveal}>
          <p className="label">What we do</p>
          <h2 id="services-title">Fabrication, <span className="accent">end to end</span></h2>
          <p>We work from our facility in Coimbatore, Tamil Nadu, on everything from a single fixture to complete structural frameworks.</p>
        </m.div>

        <ol className="srows">
          {services.map((s, i) => (
            <m.li
              key={s.title}
              className="srow"
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '0px 0px -10% 0px' }}
              transition={{ duration: 0.7, delay: i * 0.04, ease: [0.16, 1, 0.3, 1] }}
            >
              <span className="srow__n" aria-hidden="true">{pad2(i + 1)}</span>
              <h3 className="srow__title">{s.title}</h3>
              <p className="srow__desc">{s.desc}</p>
              <span className="label srow__tag">{s.tag}</span>
              <a href="#contact" className="srow__link" aria-label={`Get a quote for ${s.title}`}>
                <ArrowUpRight size={22} aria-hidden="true" />
              </a>
            </m.li>
          ))}
        </ol>
      </div>
    </section>
  );
}
