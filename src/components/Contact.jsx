import React, { useEffect, useRef, useState } from 'react';
import { m, AnimatePresence } from 'framer-motion';
import { Phone, Mail, MapPin, Clock, FileText, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import { company, contact, enquiryOptions } from '../data/site';
import { reveal } from '../lib/utils';
import { sendEnquiryEmail, whatsappEnquiryUrl } from '../lib/enquiry';
import { downloadEnquiryPdf } from '../lib/enquiryPdf';
import WhatsAppIcon from './WhatsAppIcon';
import './contact.css';

const EMPTY = { name: '', email: '', phone: '', service: '', message: '', botcheck: '' };
const RESET_AFTER_MS = 1200; // success message shows, then a fresh empty form returns


export default function Contact() {
  const [data, setData] = useState(EMPTY);
  const [pdf, setPdf] = useState(true);
  const [status, setStatus] = useState('idle'); // idle | sending | success | error
  const [channel, setChannel] = useState('email'); // which button was used: email | whatsapp
  const resetTimer = useRef(0);
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const set = (e) => setData((d) => ({ ...d, [e.target.name]: e.target.value }));

  const whatsappHref = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(`Hello ${company.name}, I would like a quote.`)}`;

  // Show the success message, then bring back an empty form
  const finish = (sent) => {
    if (pdf) downloadEnquiryPdf(sent).catch(() => {});
    setStatus('success');
    resetTimer.current = window.setTimeout(() => {
      setData(EMPTY);
      setStatus('idle');
    }, RESET_AFTER_MS);
  };

  // Email button: sends automatically to our inbox.
  // WhatsApp button: opens WhatsApp with the enquiry typed in (visitor presses send).
  const onSubmit = async (e) => {
    e.preventDefault();
    if (status === 'sending') return;
    const via = e.nativeEvent.submitter?.value === 'whatsapp' ? 'whatsapp' : 'email';
    const sent = { ...data };
    setChannel(via);

    if (via === 'whatsapp') {
      // Opened right away (no await before it) so pop-up blockers allow it
      window.open(whatsappEnquiryUrl(sent), '_blank', 'noopener');
      finish(sent);
      return;
    }

    setStatus('sending');
    try {
      await sendEnquiryEmail(sent);
      finish(sent);
    } catch {
      setStatus('error'); // details stay in the form so nothing is lost
    }
  };

  return (
    <section id="contact" className="section section--alt contact" aria-labelledby="contact-title">
      <div className="container">
        <div className="contact__grid">
          {/* ── Direct contact ── */}
          <m.div className="contact__info" {...reveal}>
            <p className="label contact__eyebrow">Get a quote</p>
            <h2 id="contact-title">Start your <span className="accent">project</span></h2>
            <p className="contact__lead">
              Send us your drawing or idea. We will get back to you with questions, a timeline and a quote.
            </p>

            <div className="contact__actions">
              <a className="btn btn--primary" href={whatsappHref} target="_blank" rel="noopener noreferrer">
                <WhatsAppIcon size={18} /> WhatsApp us
              </a>
              <a className="btn btn--outline" href={contact.phoneHref}>
                <Phone size={18} aria-hidden="true" /> Call {contact.phoneDisplay}
              </a>
            </div>

            <ul className="contact__list">
              <li>
                <Mail size={18} aria-hidden="true" />
                <div><span className="label">Email</span><a href={`mailto:${contact.email}`}>{contact.email}</a></div>
              </li>
              <li>
                <MapPin size={18} aria-hidden="true" />
                <div>
                  <span className="label">Factory</span>
                  <a href={contact.mapLink} target="_blank" rel="noopener noreferrer">
                    <strong className="contact__line contact__company">{company.name}</strong>
                    {contact.addressLines.map((l) => <span key={l} className="contact__line">{l}</span>)}
                  </a>
                </div>
              </li>
              {company.gstin && (
                <li>
                  <FileText size={18} aria-hidden="true" />
                  <div><span className="label">GSTIN</span><span className="contact__gst">{company.gstin}</span></div>
                </li>
              )}
              <li>
                <Clock size={18} aria-hidden="true" />
                <div><span className="label">Working hours</span><span>{contact.hours}</span></div>
              </li>
            </ul>
          </m.div>

          {/* ── Enquiry form ── */}
          <m.form className="form" onSubmit={onSubmit} {...reveal}>
            <div className="form__row">
              <div className="field">
                <label htmlFor="f-name">Full name *</label>
                <input id="f-name" name="name" autoComplete="name" required value={data.name} onChange={set} />
              </div>
              <div className="field">
                <label htmlFor="f-email">Email *</label>
                <input id="f-email" name="email" type="email" autoComplete="email" required value={data.email} onChange={set} />
              </div>
            </div>
            <div className="form__row">
              <div className="field">
                <label htmlFor="f-phone">Phone</label>
                <input id="f-phone" name="phone" type="tel" autoComplete="tel" placeholder="+91" value={data.phone} onChange={set} />
              </div>
              <div className="field">
                <label htmlFor="f-service">Service</label>
                <select id="f-service" name="service" value={data.service} onChange={set}>
                  <option value="">Select a service…</option>
                  {enquiryOptions.map((o) => <option key={o} value={o}>{o}</option>)}
                </select>
              </div>
            </div>
            <div className="field">
              <label htmlFor="f-message">Project details *</label>
              <textarea
                id="f-message" name="message" rows={5} required
                placeholder="Material, quantity, dimensions, deadline…"
                value={data.message} onChange={set}
              />
            </div>

            <label className="check">
              <input type="checkbox" checked={pdf} onChange={(e) => setPdf(e.target.checked)} />
              <span>Also download a PDF copy of my enquiry</span>
            </label>

            {/* Honeypot: hidden from people; bots fill it in and get dropped */}
            <div className="visually-hidden" aria-hidden="true">
              <label htmlFor="f-botcheck">Leave this empty</label>
              <input id="f-botcheck" name="botcheck" tabIndex={-1} autoComplete="off" value={data.botcheck} onChange={set} />
            </div>

            {/* Two ways to send: each goes straight to our team through that channel only */}
            <div className="form__sends">
              <button
                type="submit"
                name="channel"
                value="email"
                className="btn btn--primary form__send"
                disabled={status === 'sending'}
                aria-describedby="form-help"
              >
                {status === 'sending' && channel === 'email'
                  ? <><Loader2 size={18} className="spin" aria-hidden="true" /> Sending…</>
                  : <><Mail size={18} aria-hidden="true" /> Send via Email</>}
              </button>
              <button
                type="submit"
                name="channel"
                value="whatsapp"
                className="btn form__send form__send--wa"
                disabled={status === 'sending'}
                aria-describedby="form-help"
              >
<WhatsAppIcon size={18} /> Send via WhatsApp
              </button>
            </div>
            <p className="form__help" id="form-help">
              Email sends your enquiry straight to our inbox. WhatsApp opens with your enquiry typed in; just press send.
            </p>

            <div aria-live="polite">
              {status === 'error' && (
                <p className="form__status form__status--error">
                  <AlertCircle size={18} aria-hidden="true" />
                  <span>
                    Sorry, we couldn't send that by email right now.
                    Your details are still here: try Send via WhatsApp, or call us on{' '}
                    <a href={contact.phoneHref}>{contact.phoneDisplay}</a>.
                  </span>
                </p>
              )}
            </div>

            {/* Success message over the form; the empty form returns after RESET_AFTER_MS */}
            <AnimatePresence>
              {status === 'success' && (
                <m.div
                  className="form__success"
                  role="status"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                >
                  <m.span
                    className="form__success-icon"
                    initial={{ scale: 0.6, opacity: 0 }}
                    animate={{ scale: 1, opacity: 1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 20 }}
                  >
                    <CheckCircle2 size={44} aria-hidden="true" />
                  </m.span>
                  {channel === 'whatsapp' ? (
                    <>
                      <p className="form__success-title">WhatsApp is ready</p>
                      <p className="form__success-text">Your enquiry is typed in. Press send in WhatsApp to reach us.</p>
                    </>
                  ) : (
                    <>
                      <p className="form__success-title">Enquiry sent successfully</p>
                      <p className="form__success-text">Thank you! Our team will get back to you soon.</p>
                    </>
                  )}
                </m.div>
              )}
            </AnimatePresence>
          </m.form>
        </div>

        {/* ── Map ── */}
        <m.div className="map" {...reveal}>
          <iframe
            title="Lift Arc Industries factory location on Google Maps"
            src={contact.mapEmbed}
            loading="lazy"
            referrerPolicy="strict-origin-when-cross-origin"
            allowFullScreen
          />
        </m.div>
      </div>
    </section>
  );
}
