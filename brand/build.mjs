// Builds every brand asset: `npm run build` in this folder.
// Colors and logo geometry come from public/brand-guide.html.
import fs from 'node:fs';
import PDFDocument from 'pdfkit';
import { bounds, crop, disc, drawOnPdf, fit, fontPath, place, rect, ring, text, toSvg, writePdf, writePng } from './art.mjs';

const C = {
  pine: '#163B2A', pineDeep: '#0D271B', chalk: '#F2EFE7', chalkDim: '#CFD3C3',
  stripe: '#52C878', stripeBright: '#8EE8A8', sage: '#3F8A5C', stone: '#3A3A36',
  black: '#000000', white: '#FFFFFF',
};
const NAME = 'Mark Reyes';
const ROLE = 'Instructor';
const SITE = 'couchtofirststripe.com';
const EMAIL = 'couchtofirststripe@gmail.com';
const TAGLINE = 'Everybody starts somewhere.';

// base: bar + "COUCH TO". accent: "FIRST STRIPE". No stripe color means a
// one-color version, where the stripe is an open gap.
const THEMES = {
  'on-light': { base: C.pine, stripe: C.stripe, accent: C.sage },
  'on-dark': { base: C.chalk, stripe: C.stripe, accent: C.stripe },
  black: { base: C.black, accent: C.black },
  white: { base: C.white, accent: C.white },
};
// Two inks instead of three: pine lettering, so only the stripe is green.
const TWO_INK_LIGHT = { base: C.pine, stripe: C.stripe, accent: C.pine };

/* ---------- LOGOS ---------- */
// The mark is 90 x 30 units: bar 64, stripe 12, end 14.
const mark = (t, { x = 0, y = 0, scale = 1 } = {}) =>
  place(
    [rect(0, 0, 64, 30, t.base), t.stripe && rect(64, 0, 12, 30, t.stripe), rect(76, 0, 14, 30, t.base)].filter(Boolean),
    { x, y, scale },
  );

const icon = (t) => crop(mark(t));

const horizontal = (t) => {
  const words = [
    text('COUCH TO', { x: 96, y: 42, size: 28, spacing: 0.5, fill: t.base }),
    text('FIRST STRIPE', { x: 96, y: 72, size: 28, spacing: 0.5, fill: t.accent }),
  ];
  const b = bounds(words);
  const scale = 0.767;
  return crop([...mark(t, { x: 13.67, y: b.y + b.h / 2 - 15 * scale, scale }), ...words]);
};

const stacked = (t) => crop([
  ...mark(t, { x: 55, y: 0 }),
  text('COUCH TO', { x: 100, y: 88, size: 52, spacing: 1, anchor: 'middle', fill: t.base }),
  text('FIRST STRIPE', { x: 100, y: 136, size: 52, spacing: 1, anchor: 'middle', fill: t.accent }),
]);

// The tagline in sentence case, set to the full width of the logo above it.
const withTagline = (logo, t, gap) => {
  const line = crop([text(TAGLINE, { x: 0, y: 0, size: 20, font: 'bold', fill: t.base })]);
  const scale = logo.w / line.w;
  return crop([...logo.shapes, ...place(line.shapes, { y: logo.h + gap, scale })]);
};

// The tagline as the headline: three lines of capitals, with the mark filling
// the rest of the short middle line.
const statement = (t) => {
  const line = (str, y) => text(str, { x: 0, y, size: 50, spacing: 1, fill: t.base });
  const lines = [line('EVERYBODY', 40), line('STARTS', 87), line('SOMEWHERE.', 134)];
  const right = Math.max(...lines.map((l) => { const b = bounds([l]); return b.x + b.w; }));
  const starts = bounds([lines[1]]);
  const left = starts.x + starts.w + 9;
  const scale = (right - left) / 90;
  return crop([...lines, ...mark(t, { x: left, y: 67 - 15 * scale, scale })]);
};

// Badges are 140 units across with the contents centered on 70.
const badge = (t, { words, field }) => ({
  w: 140,
  h: 140,
  shapes: [
    field && disc(70, 70, 70, field),
    ring(70, 70, 66, 2, t.base),
    ...(words
      ? [
          ...mark(t, { x: 47.5, y: 39.5, scale: 0.5 }),
          text('COUCH TO', { x: 70, y: 82, size: 14, spacing: 1, anchor: 'middle', fill: t.base }),
          text('FIRST STRIPE', { x: 70, y: 102, size: 14, spacing: 1, anchor: 'middle', fill: t.accent }),
        ]
      : mark(t, { x: 29.5, y: 56.5, scale: 0.9 })),
  ].filter(Boolean),
});

const logos = {};
for (const [theme, t] of Object.entries(THEMES)) {
  logos[`icon-${theme}`] = icon(t);
  logos[`horizontal-${theme}`] = horizontal(t);
  logos[`stacked-${theme}`] = stacked(t);
  logos[`horizontal-tagline-${theme}`] = withTagline(horizontal(t), t, 11);
  logos[`stacked-tagline-${theme}`] = withTagline(stacked(t), t, 12);
  logos[`tagline-${theme}`] = statement(t);
}
for (const [kind, words] of [['badge-wordmark', true], ['badge-icon', false]]) {
  logos[`${kind}-color`] = badge(THEMES['on-dark'], { words, field: C.pine });
  logos[`${kind}-black`] = badge(THEMES.black, { words });
  logos[`${kind}-white`] = badge(THEMES.white, { words });
}

/* ---------- EVERYDAY ---------- */
const panel = (w, h, fill, ...groups) => ({ w, h, shapes: [rect(0, 0, w, h, fill), ...groups.flat()] });
const dark = THEMES['on-dark'];
const light = THEMES['on-light'];

// US business card in points: 3.5 x 2 in, plus 0.125 in bleed on every side.
const cardFront = panel(270, 162, C.pine,
  fit(horizontal(dark), { cx: 27 + 75, cy: 47, w: 150 }),
  [
    text(NAME, { x: 27, y: 96, size: 11, font: 'bold', fill: C.chalk }),
    text(ROLE, { x: 27, y: 108, size: 8, font: 'body', fill: C.chalkDim }),
    text(SITE, { x: 27, y: 128, size: 7.5, font: 'mono', fill: C.stripeBright }),
    text(EMAIL, { x: 27, y: 139, size: 7.5, font: 'mono', fill: C.stripeBright }),
  ]);
const cardBack = panel(270, 162, C.chalk,
  fit(statement(light), { cx: 135, cy: 81, w: 168, h: 90 }));

const signatureLogo = panel(480, 140, C.pine, fit(horizontal(dark), { cx: 240, cy: 70, w: 416, h: 92 }));

const avatar = (words) => {
  const b = badge(dark, { words });
  return panel(1080, 1080, C.pine, fit(b, { cx: 540, cy: 540, w: 1020 }));
};
const banner = (w, h, logoWidth) =>
  panel(w, h, C.pineDeep, fit(withTagline(horizontal(dark), dark, 11), { cx: w / 2, cy: h / 2, w: logoWidth }));
const social = {
  'avatar-icon': avatar(false),
  'avatar-wordmark': avatar(true),
  'youtube-banner': banner(2560, 1440, 900),
  'facebook-cover': banner(1702, 630, 760),
  'tagline-post': panel(1080, 1080, C.pine,
    fit(statement(dark), { cx: 540, cy: 480, w: 820 }),
    fit(horizontal(dark), { cx: 540, cy: 925, w: 300 })),
};

const signatureHtml = `<!doctype html>
<html lang="en">
<head><meta charset="UTF-8"><title>Email signature</title></head>
<body>
<!-- Open in a browser, select everything, copy, and paste into your email signature settings. -->
<table cellpadding="0" cellspacing="0" border="0" style="font-family:Arial,Helvetica,sans-serif;font-size:13px;line-height:19px;">
  <tr>
    <td style="padding-right:16px;vertical-align:middle;">
      <a href="https://${SITE}/"><img src="https://${SITE}/images/email-signature.png" width="180" height="53" alt="Couch to First Stripe" style="display:block;border:0;"></a>
    </td>
    <td style="vertical-align:middle;">
      <strong style="font-size:14px;">${NAME}</strong><br>
      ${ROLE}<br>
      <a href="https://${SITE}/" style="color:${C.sage};">${SITE}</a><br>
      <a href="mailto:${EMAIL}" style="color:${C.sage};">${EMAIL}</a><br>
      <em>${TAGLINE}</em>
    </td>
  </tr>
</table>
</body>
</html>
`;

/* ---------- MERCH (sizes in inches) ---------- */
const stickerBleed = 0.125;
const stickerArt = (() => {
  const b = badge(dark, { words: true });
  const size = 140 * (1 + (2 * stickerBleed) / 3);
  return panel(size, size, C.pine, place(b.shapes, { x: (size - 140) / 2, y: (size - 140) / 2 }));
})();
const taglineSticker = panel(130, 130, C.pine, fit(statement(dark), { cx: 65, cy: 65, w: 98 }));
const merch = {
  'tee-icon-light-garment': { art: icon(TWO_INK_LIGHT), width: 10 },
  'tee-icon-dark-garment': { art: icon(dark), width: 10 },
  'tee-lockup-light-garment': { art: stacked(TWO_INK_LIGHT), width: 10 },
  'tee-lockup-dark-garment': { art: stacked(dark), width: 10 },
  'tee-tagline-light-garment': { art: statement(TWO_INK_LIGHT), width: 11 },
  'tee-tagline-dark-garment': { art: statement(dark), width: 11 },
  'cap-icon-dark-cap': { art: icon(dark), width: 3.5 },
  'cap-icon-light-cap': { art: icon(TWO_INK_LIGHT), width: 3.5 },
  'gi-patch': { art: logos['badge-wordmark-color'], width: 3.5 },
  'sticker-badge': { art: stickerArt, width: 3 + 2 * stickerBleed, bleed: stickerBleed },
  'sticker-tagline': { art: taglineSticker, width: 3 + 2 * stickerBleed, bleed: stickerBleed },
};
const inches = (art, width) => `${width} x ${+((width * art.h) / art.w).toFixed(2)} in`;

const specs = [
  { file: 'tee-icon-*', preview: 'tee-icon-dark-garment', bg: C.pine, name: 'Tee, icon',
    lines: ['Screen print, 2 inks. Center of chest.', `Print size: ${inches(merch['tee-icon-dark-garment'].art, 10)}`,
      'Light garment: Deep Pine + Stripe Green', 'Dark garment: Chalk White + Stripe Green'] },
  { file: 'tee-lockup-*', preview: 'tee-lockup-dark-garment', bg: C.pine, name: 'Tee, logo with name',
    lines: ['Screen print, 2 inks. Center of chest or back.', `Print size: ${inches(merch['tee-lockup-dark-garment'].art, 10)}`,
      'Light garment: Deep Pine + Stripe Green', 'Dark garment: Chalk White + Stripe Green'] },
  { file: 'tee-tagline-*', preview: 'tee-tagline-dark-garment', bg: C.pine, name: 'Tee, tagline',
    lines: ['Screen print, 2 inks. Center of chest or back.', `Print size: ${inches(merch['tee-tagline-dark-garment'].art, 11)}`,
      'Light garment: Deep Pine + Stripe Green', 'Dark garment: Chalk White + Stripe Green'] },
  { file: 'cap-icon-*', preview: 'cap-icon-dark-cap', bg: C.pine, name: 'Cap, front panel',
    lines: ['Embroidery, 2 thread colors. Vendor to digitize.', `Stitched size: ${inches(merch['cap-icon-dark-cap'].art, 3.5)}`,
      'Dark cap: Chalk White + Stripe Green', 'Light cap: Deep Pine + Stripe Green'] },
  { file: 'gi-patch', preview: 'gi-patch', bg: C.chalk, name: 'Gi patch',
    lines: ['Embroidered or woven, 3 colors. Vendor to digitize.', 'Finished size: 3.5 in circle. Letters are 0.28 in tall.',
      'Deep Pine field, Chalk White + Stripe Green', 'Border: Deep Pine. Backing: sew-on.'] },
  { file: 'sticker-badge', preview: 'gi-patch', bg: C.chalk, name: 'Sticker, round badge',
    lines: ['Die-cut vinyl, full color.', 'Finished size: 3 in circle.',
      'Art is a 3.25 in square with 0.125 in bleed.', 'Cut a 3 in circle on the center.'] },
  { file: 'sticker-tagline', preview: 'tee-tagline-dark-garment', bg: C.pine, name: 'Sticker, tagline',
    lines: ['Vinyl, full color. Square corners, not rounded.', 'Finished size: 3 x 3 in.',
      'Art is a 3.25 in square with 0.125 in bleed.'] },
];

function writeSpecSheet(file) {
  return new Promise((resolve, reject) => {
    const doc = new PDFDocument({ size: 'LETTER', margin: 0, info: { Title: 'Couch to First Stripe merchandise specs', Author: 'Couch to First Stripe', CreationDate: new Date('2027-01-01T00:00:00Z') } });
    doc.pipe(fs.createWriteStream(file).on('finish', resolve).on('error', reject));
    for (const [n, f] of [['display', 'BigShouldersDisplay-ExtraBold'], ['body', 'WorkSans-Regular'], ['bold', 'WorkSans-SemiBold']]) doc.registerFont(n, fontPath(f));
    const line = (str, x, y, font, size, color = C.stone) => doc.font(font).fontSize(size).fillColor(color).text(str, x, y, { lineBreak: false });
    drawOnPdf(doc, fit(horizontal(light), { cx: 48 + 65, cy: 56, w: 130 }));
    line('Merchandise Specs', 48, 88, 'display', 26, C.pine);
    line('Art is vector and sized at 100%. Keep the corners square and the proportions fixed.', 48, 122, 'body', 10);
    let y = 150;
    const footer = () => line(`${NAME}  ·  ${EMAIL}  ·  ${SITE}`, 48, 744, 'body', 9);
    for (const [i, s] of specs.entries()) {
      if (i === 5) {
        footer();
        doc.addPage();
        y = 48;
      }
      drawOnPdf(doc, [rect(48, y, 130, 84, s.bg), ...fit(merch[s.preview].art, { cx: 113, cy: 42 + y, w: 104, h: 68 })]);
      line(s.name, 198, y, 'bold', 12, C.pine);
      s.lines.forEach((l, i) => line(l, 198, y + 19 + i * 14, 'body', 9.5));
      line(`Files: ${s.file}.pdf, .svg, .png`, 198, y + 75, 'body', 8.5, C.sage);
      y += 97;
    }
    line('Colors', 48, y + 4, 'bold', 12, C.pine);
    line('CMYK values are approximate. Match to Pantone or thread swatches and send a proof before production.', 48, y + 21, 'body', 9.5);
    [['Deep Pine', C.pine, '22, 59, 42', '63, 0, 29, 77'], ['Chalk White', C.chalk, '242, 239, 231', '0, 1, 5, 5'], ['Stripe Green', C.stripe, '82, 200, 120', '59, 0, 40, 22']].forEach(([n, hex, rgb, cmyk], i) => {
      const x = 48 + i * 174;
      doc.rect(x, y + 42, 28, 44).lineWidth(0.5).fillAndStroke(hex, C.chalkDim);
      line(n, x + 36, y + 41, 'bold', 9.5, C.pine);
      line(`HEX ${hex}`, x + 36, y + 54, 'body', 8);
      line(`RGB ${rgb}`, x + 36, y + 65, 'body', 8);
      line(`CMYK ${cmyk}`, x + 36, y + 76, 'body', 8);
    });
    footer();
    doc.end();
  });
}

/* ---------- WRITE ---------- */
const out = (p) => new URL(p, import.meta.url).pathname;
for (const d of ['logo/svg', 'logo/png', 'logo/pdf', 'everyday', 'merch']) fs.mkdirSync(out(d), { recursive: true });
const jobs = [];
for (const [name, art] of Object.entries(logos)) {
  const title = 'Couch to First Stripe';
  fs.writeFileSync(out(`logo/svg/${name}.svg`), toSvg(art, { title }));
  jobs.push(writePng(out(`logo/png/${name}.png`), art, 2000), writePdf(out(`logo/pdf/${name}.pdf`), [art], { pageWidth: 4, title }));
}
for (const [name, { art, width, bleed }] of Object.entries(merch)) {
  fs.writeFileSync(out(`merch/${name}.svg`), toSvg(art, { title: 'Couch to First Stripe', width: `${width}in`, height: `${(width * art.h) / art.w}in` }));
  jobs.push(writePng(out(`merch/${name}.png`), art, width * 300, 300), writePdf(out(`merch/${name}.pdf`), [art], { pageWidth: width, bleed, title: name }));
}
for (const [name, art] of Object.entries(social)) jobs.push(writePng(out(`everyday/${name}.png`), art, art.w));
jobs.push(
  writePdf(out('everyday/business-card.pdf'), [cardFront, cardBack], { pageWidth: 3.75, bleed: 0.125, title: 'Couch to First Stripe business card' }),
  writePng(out('everyday/business-card-front.png'), cardFront, 1125, 300),
  writePng(out('everyday/business-card-back.png'), cardBack, 1125, 300),
  writePng(out('../public/images/email-signature.png'), signatureLogo, 480),
  writeSpecSheet(out('merch/spec-sheet.pdf')),
);
fs.writeFileSync(out('everyday/email-signature.html'), signatureHtml);
await Promise.all(jobs);
console.log(`Built ${Object.keys(logos).length} logos, ${Object.keys(merch).length} merch files, and the everyday set.`);
