/**
 * Sends an enquiry straight to the business, with no email app or WhatsApp
 * screen in between.
 *
 *  1. Email:    Web3Forms (https://web3forms.com) delivers the form to the inbox
 *               linked to VITE_WEB3FORMS_KEY. That key is designed to be public.
 *  2. WhatsApp: our Vercel function /api/whatsapp forwards it to the owner's
 *               WhatsApp. Its CallMeBot key stays on the server.
 *
 * Both run in parallel. The enquiry counts as sent if at least one channel
 * delivers it. Keys are set in Vercel → Settings → Environment Variables
 * (see .env.example).
 */
import { company } from '../data/site';

const WEB3FORMS_KEY = import.meta.env.VITE_WEB3FORMS_KEY;
const TIMEOUT_MS = 12000;

/** fetch that gives up after TIMEOUT_MS so the button never spins forever */
const fetchWithTimeout = (url, options) => {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  return fetch(url, { ...options, signal: ctrl.signal }).finally(() => clearTimeout(timer));
};

const sendEmail = async (d) => {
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
};

const sendWhatsApp = async (d) => {
  const res = await fetchWithTimeout('/api/whatsapp', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(d),
  });
  if (!res.ok) throw new Error(`WhatsApp failed (${res.status})`);
};

/**
 * Sends to both channels.
 * Returns { email: boolean, whatsapp: boolean } — which channels succeeded.
 * Throws only if neither channel delivered the enquiry.
 */
export async function sendEnquiry(d) {
  const [email, whatsapp] = await Promise.allSettled([sendEmail(d), sendWhatsApp(d)]);
  const result = { email: email.status === 'fulfilled', whatsapp: whatsapp.status === 'fulfilled' };
  if (!result.email && !result.whatsapp) {
    const reasons = [email, whatsapp].map((r) => r.reason?.message).filter(Boolean).join('; ');
    throw new Error(reasons || 'Could not send the enquiry');
  }
  return result;
}
