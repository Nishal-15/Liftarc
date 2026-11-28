import React, { useEffect, useState } from 'react';
import { company, contact } from '../data/site';
import WhatsAppIcon from './WhatsAppIcon';

/** Floating WhatsApp button (logo only). Appears once the visitor scrolls past the hero. */
export default function WhatsAppFab() {
  const [show, setShow] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      const heroEnd = (document.getElementById('home')?.offsetHeight ?? window.innerHeight) - window.innerHeight * 0.5;
      setShow(window.scrollY > heroEnd);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const href = `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(`Hello ${company.name}, I would like a quote.`)}`;

  return (
    <a
      className={`fab ${show ? 'fab--show' : ''}`}
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp"
      title="Chat on WhatsApp"
      tabIndex={show ? 0 : -1}
    >
      <WhatsAppIcon size={30} />
    </a>
  );
}
