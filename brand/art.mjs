// Drawing helpers. Artwork is a list of filled shapes, each a list of path
// commands, so the same art can be written as SVG, PNG, or PDF. Text becomes
// outlines: no output file depends on an installed font.
import fs from 'node:fs';
import * as opentypeModule from 'opentype.js';
import PDFDocument from 'pdfkit';
import sharp from 'sharp';

const opentype = opentypeModule.default ?? opentypeModule;
const here = new URL('.', import.meta.url);
export const fontPath = (name) => new URL(`fonts/${name}.ttf`, here).pathname;
const loadFont = (name) => {
  const b = fs.readFileSync(fontPath(name));
  return opentype.parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.length));
};
const fonts = {
  display: loadFont('BigShouldersDisplay-ExtraBold'),
  body: loadFont('WorkSans-Regular'),
  bold: loadFont('WorkSans-SemiBold'),
  mono: loadFont('IBMPlexMono-Medium'),
};

/* ---------- SHAPES ---------- */
export const rect = (x, y, w, h, fill) => ({
  fill,
  cmds: [['M', x, y], ['L', x + w, y], ['L', x + w, y + h], ['L', x, y + h], ['Z']],
});

const circleCmds = (cx, cy, r, reverse = false) => {
  const k = r * 0.5522847498;
  const s = reverse ? -1 : 1;
  return [
    ['M', cx + r, cy],
    ['C', cx + r, cy + s * k, cx + k, cy + s * r, cx, cy + s * r],
    ['C', cx - k, cy + s * r, cx - r, cy + s * k, cx - r, cy],
    ['C', cx - r, cy - s * k, cx - k, cy - s * r, cx, cy - s * r],
    ['C', cx + k, cy - s * r, cx + r, cy - s * k, cx + r, cy],
    ['Z'],
  ];
};
export const disc = (cx, cy, r, fill) => ({ fill, cmds: circleCmds(cx, cy, r) });
export const ring = (cx, cy, r, width, fill) => ({
  fill,
  cmds: [...circleCmds(cx, cy, r + width / 2), ...circleCmds(cx, cy, r - width / 2, true)],
});

/** Baseline-positioned text as one outlined shape. `spacing` is in units. */
export function text(str, { x, y, size, font = 'display', spacing = 0, anchor = 'start', fill }) {
  const f = fonts[font];
  const scale = size / f.unitsPerEm;
  const glyphs = [...str].map((ch) => f.charToGlyph(ch));
  const offsets = [];
  let width = 0;
  glyphs.forEach((g, i) => {
    offsets.push(width);
    width += g.advanceWidth * scale;
    if (i < glyphs.length - 1) width += f.getKerningValue(g, glyphs[i + 1]) * scale + spacing;
  });
  const start = anchor === 'middle' ? x - width / 2 : x;
  const cmds = glyphs.flatMap((g, i) =>
    g.getPath(start + offsets[i], y, size).commands.map((c) => {
      if (c.type === 'Z') return ['Z'];
      if (c.type === 'Q') return ['Q', c.x1, c.y1, c.x, c.y];
      if (c.type === 'C') return ['C', c.x1, c.y1, c.x2, c.y2, c.x, c.y];
      return [c.type, c.x, c.y];
    }),
  );
  return { fill, cmds };
}

/* ---------- LAYOUT ---------- */
export const place = (shapes, { x = 0, y = 0, scale = 1 }) =>
  shapes.map((s) => ({
    ...s,
    cmds: s.cmds.map(([op, ...n]) => [op, ...n.map((v, i) => v * scale + (i % 2 ? y : x))]),
  }));

export function bounds(shapes) {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  const add = (x, y) => {
    x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y);
  };
  for (const { cmds } of shapes) {
    let px = 0, py = 0;
    for (const [op, ...n] of cmds) {
      if (op === 'Z') continue;
      if (op === 'Q' || op === 'C') {
        for (let i = 1; i < 24; i++) {
          const t = i / 24, u = 1 - t;
          const at = (k) => op === 'Q'
            ? u * u * [px, py][k] + 2 * u * t * n[k] + t * t * n[2 + k]
            : u ** 3 * [px, py][k] + 3 * u * u * t * n[k] + 3 * u * t * t * n[2 + k] + t ** 3 * n[4 + k];
          add(at(0), at(1));
        }
      }
      [px, py] = n.slice(-2);
      add(px, py);
    }
  }
  return { x: x0, y: y0, w: x1 - x0, h: y1 - y0 };
}

/** Crop art to its exact edges. */
export function crop(shapes) {
  const b = bounds(shapes);
  return { w: b.w, h: b.h, shapes: place(shapes, { x: -b.x, y: -b.y }) };
}

/** Scale art to fit a box and center it there. */
export function fit(art, { cx, cy, w = Infinity, h = Infinity }) {
  const scale = Math.min(w / art.w, h / art.h);
  return place(art.shapes, { x: cx - (art.w * scale) / 2, y: cy - (art.h * scale) / 2, scale });
}

/* ---------- OUTPUT ---------- */
const num = (v) => String(+v.toFixed(3));
const pathData = (cmds) => cmds.map(([op, ...n]) => op + n.map(num).join(' ')).join('');

export function toSvg(art, { title, width, height } = {}) {
  const size = width ? ` width="${width}" height="${height}"` : '';
  const label = title ? `<title>${title}</title>` : '';
  const paths = art.shapes.map((s) => `<path fill="${s.fill}" d="${pathData(s.cmds)}"/>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg"${size} viewBox="0 0 ${num(art.w)} ${num(art.h)}">${label}${paths}</svg>\n`;
}

export async function writePng(file, art, pixelWidth, dpi = 72) {
  const width = Math.round(pixelWidth);
  const height = Math.round((pixelWidth * art.h) / art.w);
  await sharp(Buffer.from(toSvg(art, { width, height })))
    .withMetadata({ density: dpi })
    .png({ compressionLevel: 9 })
    .toFile(file);
}

export function drawOnPdf(doc, shapes) {
  for (const s of shapes) doc.path(pathData(s.cmds)).fill(s.fill);
}

/**
 * Vector PDF, one page per art. `pageWidth` is in inches and includes any
 * bleed; `bleed` (inches) sets the trim box inside it.
 */
export function writePdf(file, arts, { pageWidth, bleed = 0, title }) {
  return new Promise((resolve, reject) => {
    // Fixed date so rebuilding unchanged art gives unchanged files.
    const info = { Title: title, Author: 'Couch to First Stripe', CreationDate: new Date('2027-01-01T00:00:00Z') };
    const doc = new PDFDocument({ autoFirstPage: false, info });
    const out = fs.createWriteStream(file).on('finish', resolve).on('error', reject);
    doc.pipe(out);
    for (const art of arts) {
      const k = (pageWidth * 72) / art.w;
      const [w, h, b] = [art.w * k, art.h * k, bleed * 72];
      doc.addPage({ size: [w, h], margin: 0 });
      doc.page.dictionary.data.BleedBox = [0, 0, w, h];
      doc.page.dictionary.data.TrimBox = [b, b, w - b, h - b];
      drawOnPdf(doc, place(art.shapes, { scale: k }));
    }
    doc.end();
  });
}
