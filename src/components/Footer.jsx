import React from 'react';
import { ArrowUpRight } from 'lucide-react';
import { company, contact, nav, services, socials } from '../data/site';
import './footer.css';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer__cta">
          <p className="footer__big">Have a drawing? <span className="accent">Let’s build it.</span></p>
          <a href="#contact" className="btn btn--primary">
            Get a Quote <ArrowUpRight size={18} aria-hidden="true" />
          </a>
        </div>

        <div className="footer__grid">
          <div className="footer__brand">
            <img src={company.logo} width={company.logoWidth} height={company.logoHeight} alt={company.name} loading="lazy" />
            <p>Precision fabrication and reliable engineering since {company.founded}. Serving manufacturing and engineering sectors from Coimbatore, Tamil Nadu.</p>
            {socials.length > 0 && (
              <ul className="footer__socials">
                {socials.map((s) => (
                  <li key={s.name}><a href={s.href} target="_blank" rel="noopener noreferrer">{s.name}</a></li>
                ))}
              </ul>
            )}
          </div>

          <nav aria-label="Footer">
            <h2 className="label">Quick links</h2>
            <ul>{nav.map((n) => <li key={n.href}><a href={n.href}>{n.name}</a></li>)}</ul>
          </nav>

          <div>
            <h2 className="label">Core services</h2>
            <ul>{services.map((s) => <li key={s.title}><a href="#services">{s.title}</a></li>)}</ul>
          </div>

          <div>
            <h2 className="label">Contact</h2>
            <ul>
              <li><a href={contact.phoneHref}>{contact.phoneDisplay}</a></li>
              <li><a href={`mailto:${contact.email}`}>{contact.email}</a></li>
              <li className="footer__addr"><strong>{company.name}</strong><br />{contact.addressLines.join(' ')}</li>
            </ul>
          </div>
        </div>

        <div className="footer__bottom">
          <p>
            © {new Date().getFullYear()} {company.name}. {company.region}.
            {company.gstin && <> · GSTIN: {company.gstin}</>}
          </p>
        </div>
      </div>
    </footer>
  );
}
