/**
 * Vercel serverless function: POST /api/whatsapp
 * Forwards a website enquiry to the owner's WhatsApp through CallMeBot
 * (https://www.callmebot.com/blog/free-api-whatsapp-messages/).
 *
 * Environment variables (Vercel → Settings → Environment Variables):
 *   CALLMEBOT_PHONE   owner's WhatsApp number with country code, e.g. 917708084027
 *   CALLMEBOT_APIKEY  the key CallMeBot sends you after activation
 * The key never reaches the browser.
 */
const MAX = { name: 100, email: 150, phone: 30, service: 80, message: 2000 };
const clean = (v, n) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, n);

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  const { CALLMEBOT_PHONE: phone, CALLMEBOT_APIKEY: apikey } = process.env;
  if (!phone || !apikey) return res.status(503).json({ ok: false, error: 'WhatsApp is not configured' });

  const body = typeof req.body === 'string' ? safeParse(req.body) : req.body || {};
  if (body.botcheck) return res.status(200).json({ ok: true }); // honeypot filled: silently drop spam

  const d = Object.fromEntries(Object.entries(MAX).map(([k, n]) => [k, clean(body[k], n)]));
  if (!d.name || !d.email || !d.message) return res.status(400).json({ ok: false, error: 'Missing required fields' });

  const text = [
    '*New website enquiry*',
    `Name: ${d.name}`,
    `Email: ${d.email}`,
    `Phone: ${d.phone || '-'}`,
    `Service: ${d.service || '-'}`,
    '',
    d.message,
  ].join('\n');

  const url = `https://api.callmebot.com/whatsapp.php?phone=${encodeURIComponent(phone)}&text=${encodeURIComponent(text)}&apikey=${encodeURIComponent(apikey)}`;
  try {
    const r = await fetch(url);
    if (!r.ok) throw new Error(`CallMeBot responded ${r.status}`);
    return res.status(200).json({ ok: true });
  } catch (err) {
    return res.status(502).json({ ok: false, error: 'Could not deliver to WhatsApp' });
  }
}

function safeParse(s) {
  try { return JSON.parse(s); } catch { return {}; }
}
