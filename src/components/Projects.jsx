import React, { useEffect, useRef, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { ArrowRight, X } from 'lucide-react';
import { projects, projectRows, equipment, photo } from '../data/site';
import { reveal } from '../lib/utils';
import './projects.css';

const SIZES = '(min-width: 992px) 400px, (min-width: 640px) 50vw, 100vw';

/* ── Product card (corporate: photo on top, text below on white) ─────── */
function ProductCard({ project, index = 0, onOpen }) {
  const img = photo(project.photo);
  return (
    <m.li
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4, delay: Math.min(index, 8) * 0.04 }}
    >
      <button
        type="button"
        className="prod"
        onClick={() => onOpen(project)}
        aria-label={`${project.title}: ${project.category}. View details`}
      >
        <span className="prod__media">
          <img
            src={img.src}
            srcSet={img.srcSet}
            sizes={SIZES}
            width={img.width}
            height={img.height}
            alt={project.alt}
            loading="lazy"
            decoding="async"
            style={{ objectPosition: project.position }}
          />
        </span>
        <span className="prod__body">
          <span className="label prod__cat">{project.category}</span>
          <span className="prod__title">{project.title}</span>
          <span className="prod__desc">{project.description}</span>
          <span className="prod__more" aria-hidden="true">
            View details <ArrowRight size={16} />
          </span>
        </span>
      </button>
    </m.li>
  );
}

/* ── Accessible dialog shell (focus, Escape, scroll lock, focus trap) ── */
function Dialog({ label, onClose, className = '', children }) {
  const ref = useRef(null);

  useEffect(() => {
    const prevFocus = document.activeElement;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    ref.current?.querySelector('[data-autofocus]')?.focus();

    const onKey = (e) => {
      if (e.key === 'Escape') { e.stopPropagation(); onClose(); }
      if (e.key !== 'Tab' || !ref.current) return;
      const f = ref.current.querySelectorAll('button, a[href], [tabindex]:not([tabindex="-1"])');
      if (!f.length) return;
      const first = f[0];
      const last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    };
    const node = ref.current;
    node?.addEventListener('keydown', onKey);
    return () => {
      node?.removeEventListener('keydown', onKey);
      document.body.style.overflow = prevOverflow;
      prevFocus?.focus?.();
    };
  }, [onClose]);

  return (
    <m.div
      ref={ref}
      className={`dialog ${className}`}
      role="dialog"
      aria-modal="true"
      aria-label={label}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.25 }}
      onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      {children}
    </m.div>
  );
}

/* ── Section ──────────────────────────────────────────────────────────── */
export default function Projects() {
  const [selected, setSelected] = useState(null);
  const [tab, setTab] = useState('All');

  // Filter tabs come from the groups in projectRows (src/data/site.js)
  const byId = Object.fromEntries(projects.map((p) => [p.id, p]));
  const groups = projectRows.map((r) => ({ title: r.title, items: r.ids.map((id) => byId[id]).filter(Boolean) }));
  const tabs = ['All', ...groups.map((g) => g.title)];
  const shown = tab === 'All' ? groups.flatMap((g) => g.items) : groups.find((g) => g.title === tab)?.items ?? [];

  return (
    <section id="products" className="section projects" aria-labelledby="projects-title">
      <div className="container">
        <m.div className="section-head section-head--split" {...reveal}>
          <div>
            <p className="label">Our products</p>
            <h2 id="projects-title">Built in our <span className="accent">workshop</span></h2>
            <p>Every piece below was fabricated on our shop floor in Coimbatore.</p>
          </div>
          <div className="tabs" role="group" aria-label="Filter products">
            {tabs.map((t) => (
              <button
                key={t}
                type="button"
                className={`tab ${tab === t ? 'is-active' : ''}`}
                aria-pressed={tab === t}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
        </m.div>

        {/* Re-keyed on tab change so the cards fade in fresh */}
        <ul className="prod-grid" key={tab}>
          {shown.map((p, i) => <ProductCard key={p.id} project={p} index={i} onOpen={setSelected} />)}
        </ul>

        {/* Equipment we supply (from the original Products section) */}
        <m.div className="equipment" {...reveal}>
          <h3 className="equipment__title">Equipment we supply</h3>
          <ul className="equipment__grid">
            {equipment.map((e) => (
              <li key={e.title} className="ecard">
                <span className="label">{e.tag}</span>
                <h4 className="ecard__title">{e.title}</h4>
                <p className="ecard__desc">{e.desc}</p>
              </li>
            ))}
          </ul>
        </m.div>
      </div>

      {/* Product detail */}
      <AnimatePresence>
        {selected && (
          <Dialog label={selected.title} className="dialog--detail" onClose={() => setSelected(null)}>
            <m.article
              className="detail"
              initial={{ y: 24, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              exit={{ y: 24, opacity: 0 }}
              transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
            >
              <div className="detail__media">
                {(() => {
                  const img = photo(selected.photo);
                  return (
                    <img
                      src={img.srcSet.split(', ').pop().split(' ')[0]}
                      width={img.width}
                      height={img.height}
                      alt={selected.alt}
                      style={{ objectPosition: selected.position }}
                    />
                  );
                })()}
                <button type="button" className="icon-btn detail__close" onClick={() => setSelected(null)} aria-label="Close product" data-autofocus>
                  <X size={20} />
                </button>
              </div>
              <div className="detail__body">
                <p className="label">{selected.category}</p>
                <h3 className="detail__title">{selected.title}</h3>
                <p className="detail__desc">{selected.description}</p>
                <a href="#contact" className="btn btn--primary" onClick={() => setSelected(null)}>
                  Request a similar job <ArrowRight size={18} aria-hidden="true" />
                </a>
              </div>
            </m.article>
          </Dialog>
        )}
      </AnimatePresence>
    </section>
  );
}
