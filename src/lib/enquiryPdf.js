/**
 * "PROJECT ENQUIRY FORM — Customer Copy" PDF (A4), matching the owner's design:
 * orange/blue bars top and bottom, full logo + company details header, navy
 * title bar, rounded field boxes, faint tilted logo watermark, "Enquiry
 * Received" note and the green tagline footer.
 *
 * jsPDF and the two images (logo, watermark) are loaded only when a visitor
 * asks for the PDF, so they never slow the page down.
 * All measurements are in millimetres on a 210 × 297 mm page.
 */
import { company, contact } from '../data/site';

const COLOR = {
  navy: [23, 50, 77],        // title bar
  ink: [15, 23, 42],         // main text
  muted: [91, 103, 115],     // labels, secondary text
  blue: [11, 141, 216],      // bars, section headings, rule
  orange: [247, 148, 29],    // logo orange: bar accents
  green: [0, 140, 69],       // tagline
  box: [244, 247, 250],      // field background
  boxLine: [219, 227, 234],  // field border
  note: [234, 245, 252],     // "Enquiry Received" background
  rule: [226, 232, 240],
};
const PAGE = { w: 210, h: 297, x: 14, right: 196 };
const TAGLINE = '"CRAFTED WITH PRECISION, BUILT WITH PASSION"';

/** fetch an image from /public and return it as a data URL for jsPDF */
const loadImage = async (url) => {
  const blob = await (await fetch(url)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

const dateText = (d) => {
  const pad = (n) => String(n).padStart(2, '0');
  return `${pad(d.getDate())} / ${pad(d.getMonth() + 1)} / ${d.getFullYear()}`;
};

/** Builds the PDF. `assets` = { logo, watermark } as data URLs. Returns the jsPDF doc. */
export function buildEnquiryPdf(jsPDF, data, assets, date = new Date()) {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const { x, right } = PAGE;
  const fullW = right - x;
  const fill = (c) => doc.setFillColor(...c);
  const ink = (c) => doc.setTextColor(...c);

  // Orange + blue bar (top and bottom)
  const bar = (y) => {
    fill(COLOR.orange); doc.rect(0, y, 42, 5, 'F');
    fill(COLOR.blue); doc.rect(42, y, PAGE.w - 42, 5, 'F');
  };
  bar(0);

  // Header: full logo (with tagline) + company details on the right
  doc.addImage(assets.logo, 'PNG', x, 14, 80, 80 * (127 / 600));
  doc.setFont('helvetica', 'bold'); doc.setFontSize(12.5); ink(COLOR.ink);
  doc.text(company.name.toUpperCase(), right, 20, { align: 'right' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.8); ink(COLOR.muted);
  doc.text('Steel Fabrication, Welding & Engineering Job Work', right, 25, { align: 'right' });
  doc.text('Coimbatore, Tamil Nadu', right, 29.5, { align: 'right' });
  doc.text(`${contact.phoneDisplay}  |  ${contact.email}`, right, 34, { align: 'right' });
  if (company.gstin) doc.text(`GSTIN: ${company.gstin}`, right, 38.5, { align: 'right' });

  doc.setDrawColor(...COLOR.blue); doc.setLineWidth(0.6);
  doc.line(x, 41, right, 41);

  // Title bar
  fill(COLOR.navy); doc.rect(x, 45, fullW, 12, 'F');
  fill(COLOR.orange); doc.rect(x, 45, 2, 12, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(15); ink([255, 255, 255]);
  doc.text('PROJECT ENQUIRY FORM', x + 7, 53);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(9);
  doc.text('Customer Copy', right - 5, 52.5, { align: 'right' });

  // Helpers: section heading and rounded field box
  const heading = (text, y) => {
    doc.setFont('helvetica', 'bold'); doc.setFontSize(10.5); ink(COLOR.blue);
    doc.text(text, x, y);
    doc.setDrawColor(...COLOR.rule); doc.setLineWidth(0.3);
    doc.line(x, y + 2.5, right, y + 2.5);
  };
  const field = (label, lines, bx, by, bw, bh) => {
    fill(COLOR.box); doc.setDrawColor(...COLOR.boxLine); doc.setLineWidth(0.3);
    doc.roundedRect(bx, by, bw, bh, 1.6, 1.6, 'FD');
    doc.setFont('helvetica', 'bold'); doc.setFontSize(7.5); ink(COLOR.muted);
    doc.text(label, bx + 3.5, by + 5);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(11.5); ink(COLOR.ink);
    doc.text(lines, bx + 3.5, by + 11.2, { lineHeightFactor: 1.35 });
  };

  const colW = (fullW - 5) / 2;
  const x2 = x + colW + 5;

  heading('CUSTOMER INFORMATION', 66);
  field('FULL NAME', data.name || '-', x, 72, colW, 15.5);
  field('PHONE NUMBER', data.phone || '-', x2, 72, colW, 15.5);
  field('EMAIL ADDRESS', data.email || '-', x, 91, colW, 15.5);
  field('DATE OF ENQUIRY', dateText(date), x2, 91, colW, 15.5);

  heading('ENQUIRY DETAILS', 117);
  field('SERVICE REQUIRED', data.service || 'Not specified', x, 122, fullW, 15.5);

  // Project details grows with longer messages
  doc.setFontSize(11.5);
  const msg = doc.splitTextToSize(data.message || '-', fullW - 7).slice(0, 22);
  const detailsH = Math.max(53, 14 + msg.length * 5.4);
  field('PROJECT DETAILS', msg, x, 141, fullW, detailsH);

  // Watermark over the details area (pre-tilted, pre-faded PNG, so it stays
  // faint and the text underneath remains readable)
  doc.addImage(assets.watermark, 'PNG', 46, 118, 150, 150 * (799 / 1409));

  // "Enquiry Received" note
  const noteY = 141 + detailsH + 9;
  fill(COLOR.note); doc.setDrawColor(...COLOR.blue); doc.setLineWidth(0.35);
  doc.roundedRect(x, noteY, fullW, 20.5, 1.6, 1.6, 'FD');
  fill(COLOR.blue); doc.rect(x, noteY, 2, 20.5, 'F');
  doc.setFont('helvetica', 'bold'); doc.setFontSize(10); ink(COLOR.ink);
  doc.text('Enquiry Received', x + 6.5, noteY + 7);
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8.6); ink(COLOR.muted);
  doc.text(['This is a copy of the enquiry you sent to us. Our team will review your', 'requirements and get back to you soon.'], x + 6.5, noteY + 12.2, { lineHeightFactor: 1.35 });

  // Footer
  doc.setDrawColor(...COLOR.rule); doc.setLineWidth(0.3);
  doc.line(x, 272, right, 272);
  doc.setFont('helvetica', 'bolditalic'); doc.setFontSize(9.5); ink(COLOR.green);
  doc.text(TAGLINE, PAGE.w / 2, 277.5, { align: 'center' });
  doc.setFont('helvetica', 'normal'); doc.setFontSize(8); ink(COLOR.muted);
  const footer = [company.name, 'Coimbatore', contact.phoneDisplay, contact.email, company.gstin && `GSTIN: ${company.gstin}`].filter(Boolean).join('  |  ');
  doc.text(footer, PAGE.w / 2, 282.5, { align: 'center' });
  bar(PAGE.h - 5);

  return doc;
}

/** Loads jsPDF + images on demand, builds the PDF and downloads it. */
export async function downloadEnquiryPdf(data) {
  const [{ jsPDF }, logo, watermark] = await Promise.all([
    import('jspdf'),
    loadImage('/logo.png'),
    loadImage('/pdf-watermark.png'),
  ]);
  const doc = buildEnquiryPdf(jsPDF, data, { logo, watermark });
  doc.save(`LiftArc_Enquiry_${(data.name || 'copy').trim().replace(/\s+/g, '_')}.pdf`);
}
