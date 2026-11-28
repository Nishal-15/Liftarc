import React from 'react';
import { m } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import { about, photo } from '../data/site';
import { reveal, pad2 } from '../lib/utils';
import './about.css';

/** Who we are + why choose us (content from the old About and Why Choose Us sections). */
export default function About() {
  const img = photo(about.photo);
  return (
    <section id="about" className="section about" aria-labelledby="about-title">
      <div className="container">
        <div className="about__grid">
          <m.figure className="about__media" {...reveal}>
            <img
              src={img.src}
              srcSet={img.srcSet}
              sizes="(min-width: 992px) 560px, 100vw"
              width={img.width}
              height={img.height}
              alt={about.photoAlt}
              loading="lazy"
              decoding="async"
            />
            <figcaption className="label">Est. 2016 · Coimbatore</figcaption>
          </m.figure>

          <m.div className="about__copy" {...reveal}>
            <div className="section-head">
              <p className="label">{about.tag}</p>
              <h2 id="about-title">{about.title}</h2>
            </div>
            {about.paragraphs.map((t) => <p key={t} className="about__p">{t}</p>)}

            <ul className="about__features">
              {about.features.map((f) => (
                <li key={f.title}>
                  <h3 className="about__ftitle">{f.title}</h3>
                  <p>{f.desc}</p>
                </li>
              ))}
            </ul>

            <a href="#contact" className="btn btn--primary">
              Discuss your project <ArrowRight size={18} aria-hidden="true" />
            </a>
          </m.div>
        </div>

        {/* Why choose us */}
        <div className="why">
          <m.div className="why__intro" {...reveal}>
            <p className="label">Why choose us</p>
            <blockquote className="why__quote">
              <p>“{about.quote}”</p>
              <footer className="label">{about.quoteBy}</footer>
            </blockquote>
          </m.div>
          <ol className="why__list">
            {about.reasons.map((r, i) => (
              <m.li
                key={r.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.7, delay: i * 0.06 }}
              >
                <span className="why__n" aria-hidden="true">{pad2(i + 1)}</span>
                <div>
                  <h3 className="why__title">{r.title}</h3>
                  <p>{r.desc}</p>
                </div>
              </m.li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}
