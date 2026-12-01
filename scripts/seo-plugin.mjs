/**
 * SEO + GEO build plugin (Vite)
 * ----------------------------------------------------------------------------
 * Everything here is generated from src/data/site.js at build time, so the
 * page content, structured data and AI-facing files never drift apart.
 *
 *  1. <head>: title, description, canonical, Open Graph / Twitter, local geo
 *     tags, and one JSON-LD graph (LocalBusiness + WebSite + Services + FAQ).
 *  2. Static HTML copy of the page inside <div id="root">: company summary,
 *     services, products, process, FAQ and contact details. Search engines
 *     and AI crawlers that don't run JavaScript can read it; React replaces it
 *     the moment the app starts (same content, so this is not cloaking).
 *  3. Files: sitemap.xml, robots.txt (AI crawlers explicitly welcome) and
 *     llms.txt (a plain-text summary for AI assistants).
 */
import {
  company, contact, seo, services, equipment, projects, about, process, industries, faqs,
} from '../src/data/site.js';

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const url = (path = '/') => `${seo.siteUrl.replace(/\/$/, '')}${path}`;
const telE164 = contact.phoneHref.replace('tel:', '');

/* ── JSON-LD graph ─────────────────────────────────────────────────────── */
function structuredData() {
  const bizId = url('/#business');
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LocalBusiness',
        '@id': bizId,
        name: company.name,
        alternateName: company.shortName,
        slogan: 'Crafted with precision, built with passion',
        description: seo.description,
        url: url('/'),
        logo: url('/logo.png'),
        image: url(seo.ogImage),
        telephone: telE164,
        email: contact.email,
        foundingDate: String(company.founded),
        ...(company.gstin ? { taxID: company.gstin } : {}),
        address: {
          '@type': 'PostalAddress',
          streetAddress: contact.address.street,
          addressLocality: contact.address.locality,
          addressRegion: contact.address.region,
          postalCode: contact.address.postalCode,
          addressCountry: contact.address.country,
        },
        geo: { '@type': 'GeoCoordinates', latitude: contact.geo.lat, longitude: contact.geo.lng },
        hasMap: contact.mapLink,
        openingHoursSpecification: [{
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: contact.openingHours.days,
          opens: contact.openingHours.opens,
          closes: contact.openingHours.closes,
        }],
        areaServed: [
          { '@type': 'City', name: 'Coimbatore' },
          { '@type': 'State', name: 'Tamil Nadu' },
          { '@type': 'Country', name: 'India' },
        ],
        knowsAbout: [...services.map((s) => s.title), 'Steel fabrication', 'Industrial welding', 'Custom engineering'],
        hasOfferCatalog: {
          '@type': 'OfferCatalog',
          name: 'Fabrication and welding services',
          itemListElement: services.map((s) => ({
            '@type': 'Offer',
            itemOffered: { '@type': 'Service', name: s.title, description: s.desc, provider: { '@id': bizId }, areaServed: 'Coimbatore, Tamil Nadu' },
          })),
        },
        contactPoint: [{
          '@type': 'ContactPoint',
          contactType: 'sales',
          telephone: telE164,
          email: contact.email,
          areaServed: 'IN',
          availableLanguage: ['English', 'Tamil'],
        }],
      },
      {
        '@type': 'WebSite',
        '@id': url('/#website'),
        url: url('/'),
        name: company.name,
        inLanguage: 'en-IN',
        publisher: { '@id': bizId },
      },
      {
        '@type': 'FAQPage',
        '@id': url('/#faq'),
        mainEntity: faqs.map((f) => ({ '@type': 'Question', name: f.q, acceptedAnswer: { '@type': 'Answer', text: f.a } })),
      },
    ],
  };
}

/* ── Static, crawler-readable copy of the page ─────────────────────────── */
function snapshot() {
  const li = (items) => items.map((t) => `<li>${t}</li>`).join('');
  return `
<div class="seo-snapshot">
  <header><p><strong>${esc(company.name)}</strong> · ${esc(company.region)}</p></header>
  <main>
    <h1>Precision steel fabrication &amp; welding in Coimbatore</h1>
    <p>${esc(seo.description)}</p>

    <section id="about"><h2>${esc(about.title)}</h2>${about.paragraphs.map((p) => `<p>${esc(p)}</p>`).join('')}
      <ul>${li(about.features.map((f) => `<strong>${esc(f.title)}</strong>: ${esc(f.desc)}`))}</ul>
    </section>

    <section id="services"><h2>Services</h2>
      <ul>${li(services.map((s) => `<strong>${esc(s.title)}</strong>: ${esc(s.desc)}`))}</ul>
      <h3>How we work</h3>
      <ol>${li(process.map((s) => `<strong>${esc(s.title)}</strong>: ${esc(s.desc)}`))}</ol>
    </section>

    <section id="products"><h2>Products built in our workshop</h2>
      <ul>${li(projects.map((p) => `<strong>${esc(p.title)}</strong> (${esc(p.category)}): ${esc(p.description)}`))}</ul>
      <h3>Equipment we supply</h3>
      <ul>${li(equipment.map((e) => `<strong>${esc(e.title)}</strong>: ${esc(e.desc)}`))}</ul>
    </section>

    <section id="testimonials"><h2>Industries we serve</h2><ul>${li(industries.map(esc))}</ul></section>

    <section id="faq"><h2>Frequently asked questions</h2>
      ${faqs.map((f) => `<h3>${esc(f.q)}</h3><p>${esc(f.a)}</p>`).join('')}
    </section>

    <section id="contact"><h2>Contact ${esc(company.name)}</h2>
      <address>
        <strong>${esc(company.name)}</strong><br>
        ${esc(contact.address.street)}, ${esc(contact.address.locality)}, ${esc(contact.address.region)} ${esc(contact.address.postalCode)}, India<br>
        Phone / WhatsApp: <a href="${contact.phoneHref}">${esc(contact.phoneDisplay)}</a><br>
        Email: <a href="mailto:${esc(contact.email)}">${esc(contact.email)}</a><br>
        Hours: ${esc(contact.hours.replace(/\s+/g, ' '))}${company.gstin ? `<br>\n        GSTIN: ${esc(company.gstin)}` : ''}
      </address>
    </section>
  </main>
</div>`;
}

/* ── llms.txt: plain summary for AI assistants (llmstxt.org convention) ── */
function llmsTxt() {
  return `# ${company.name}

> ${seo.description}

- Location: ${contact.address.street}, ${contact.address.locality}, ${contact.address.region}, India (map: ${contact.mapLink})
- Phone / WhatsApp: ${contact.phoneDisplay}
- Email: ${contact.email}
- Hours: ${contact.hours.replace(/\s+/g, ' ')}
- Established: ${company.founded}${company.gstin ? `\n- GSTIN: ${company.gstin}` : ''}
- Website: ${url('/')}

## Services
${services.map((s) => `- ${s.title}: ${s.desc}`).join('\n')}

## Products built in our workshop
${projects.map((p) => `- ${p.title} (${p.category}): ${p.description}`).join('\n')}

## Equipment we supply
${equipment.map((e) => `- ${e.title}: ${e.desc}`).join('\n')}

## How we work
${process.map((s, i) => `${i + 1}. ${s.title}: ${s.desc}`).join('\n')}

## Industries we serve
${industries.map((i) => `- ${i}`).join('\n')}

## FAQ
${faqs.map((f) => `### ${f.q}\n${f.a}`).join('\n\n')}
`;
}

const robotsTxt = () => `# Search engines and AI assistants are welcome to read this site.
User-agent: *
Allow: /

User-agent: GPTBot
Allow: /

User-agent: OAI-SearchBot
Allow: /

User-agent: ChatGPT-User
Allow: /

User-agent: ClaudeBot
Allow: /

User-agent: PerplexityBot
Allow: /

User-agent: Google-Extended
Allow: /

Sitemap: ${url('/sitemap.xml')}
`;

const sitemapXml = () => `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url><loc>${url('/')}</loc><lastmod>${new Date().toISOString().slice(0, 10)}</lastmod><changefreq>monthly</changefreq><priority>1.0</priority></url>
  <url><loc>${url('/llms.txt')}</loc><changefreq>monthly</changefreq><priority>0.3</priority></url>
</urlset>
`;

/* ── The plugin ────────────────────────────────────────────────────────── */
export default function seoPlugin() {
  return {
    name: 'liftarc-seo',
    // 'pre': fill the %PLACEHOLDERS% before Vite parses the HTML's URLs
    transformIndexHtml: { order: 'pre', handler: (html) => transformHtml(html) },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'llms.txt', source: llmsTxt() });
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt() });
      this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml() });
    },
  };
}

/** Fills the head placeholders, adds the JSON-LD graph and the page copy. */
function transformHtml(html) {
  const vars = {
    '%SEO_TITLE%': esc(seo.title),
    '%SEO_DESCRIPTION%': esc(seo.description),
    '%SITE_URL%': url('/'),
    '%OG_IMAGE%': url(seo.ogImage),
    '%GEO_REGION%': contact.address.regionCode,
    '%GEO_PLACE%': esc(`${contact.address.locality}, ${contact.address.region}`),
    '%GEO_POSITION%': `${contact.geo.lat};${contact.geo.lng}`,
    '%GEO_ICBM%': `${contact.geo.lat}, ${contact.geo.lng}`,
  };
  let out = Object.entries(vars).reduce((h, [k, v]) => h.split(k).join(v), html);
  const jsonLd = JSON.stringify(structuredData()).replace(/</g, '\\u003c');
  out = out.replace('</head>', `    <script type="application/ld+json">${jsonLd}</script>\n  </head>`);
  out = out.replace('<div id="root"></div>', `<div id="root">${snapshot()}</div>`);
  return out;
}
