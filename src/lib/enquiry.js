/**
 * Enquiry delivery.
 *
 *  - Email: sent automatically through Web3Forms (https://web3forms.com) to the
 *    inbox linked to VITE_WEB3FORMS_KEY (set in Vercel → Settings →
 *    Environment Variables; the key is designed to be public).
 *  - WhatsApp: opens WhatsApp with the enquiry already typed; the visitor
 *    presses send there. (Automatic WhatsApp sending would need Meta's paid
 *    WhatsApp Business API.)
 */
import { company, contact } from '../data/site';

const WEB3FORMS_KEY = import.meta.env.VITE_WEB3FORMS_KEY;
const TIMEOUT_MS = 12000;

/** fetch that gives up after TIMEOUT_MS so the button never spins forever */
const fetchWithTimeout = (url, options) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  return fetch(url, { ...options, signal: ctrl.signal }).finally(() => clearTimeout(timer));
};

/** Sends the enquiry to our inbox. Throws if delivery fails. */
export async function sendEnquiryEmail(d) {
  if (!WEB3FORMS_KEY) throw new Error('Email is not configured (VITE_WEB3FORMS_KEY missing)');
  const res = await fetchWithTimeout('https://api.web3forms.com/submit', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify({
      access_key: WEB3FORMS_KEY,
      subject: `New enquiry from ${d.name} via ${company.shortName} website`,
      from_name: `${company.name} website`,
      replyto: d.email,
      name: d.name,
      email: d.email,
      phone: d.phone || '-',
      service: d.service || '-',
      message: d.message,
      botcheck: d.botcheck || '', // honeypot: real visitors leave it empty
    }),
  });
  const json = await res.json().catch(() => ({}));
  if (!res.ok || json.success === false) throw new Error(json.message || `Email failed (${res.status})`);
}

/** WhatsApp link with the enquiry pre-typed (opens the app / WhatsApp Web). */
export function whatsappEnquiryUrl(d) {
  const text = [
    `Hello ${company.name}, I'd like a quote.`,
    '',
    `Name: ${d.name}`,
    `Email: ${d.email}`,
    `Phone: ${d.phone || '-'}`,
    `Service: ${d.service || '-'}`,
    '',
    d.message,
  ].join('\n');
  return `https://wa.me/${contact.whatsapp}?text=${encodeURIComponent(text)}`;
}
