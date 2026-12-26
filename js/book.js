// Dagboek als boekje: elke bladzijde wordt een tekening (A5), samen in één pdf. Alles gebeurt op de telefoon.
const W = 1240, H = 1748, M = 120, BOTTOM = H - 150;
const INK = '#332a52', SOFT = '#6b6285';
const font = (size, weight = 400) => `${weight} ${size}px Familjen, system-ui, sans-serif`;

export function wrap(measure, text, width) {
  const lines = [];
  for (const para of text.replace(/\r/g, '').split('\n')) {
    let line = '';
    for (let word of para.split(/\s+/)) {
      if (line && measure(`${line} ${word}`) <= width) { line += ` ${word}`; continue; }
      if (line) { lines.push(line); line = ''; }
      // Een woord dat breder is dan de bladzijde knippen we.
      while (measure(word) > width) { const cs = [...word]; let n = cs.length; while (n > 1 && measure(cs.slice(0, n).join('')) > width) n--; lines.push(cs.slice(0, n).join('')); word = cs.slice(n).join(''); }
      line = word;
    }
    lines.push(line);
  }
  while (lines.length && !lines.at(-1)) lines.pop();
  return lines;
}

// jpegs: [Uint8Array]. Eén afbeelding per bladzijde van A5.
export function pdf(jpegs, w = W, h = H) {
  const enc = new TextEncoder(), chunks = [], offsets = [];
  let size = 0;
  const put = x => { const b = typeof x === 'string' ? enc.encode(x) : x; chunks.push(b); size += b.length; };
  const obj = (n, ...parts) => { offsets[n] = size; put(`${n} 0 obj\n`); parts.forEach(put); put('\nendobj\n'); };
  put('%PDF-1.4\n');
  put(new Uint8Array([37, 226, 227, 207, 211, 10]));
  const box = '0 0 419.53 595.28';
  obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
  obj(2, `<< /Type /Pages /Count ${jpegs.length} /Kids [${jpegs.map((_, i) => `${3 + i * 3} 0 R`).join(' ')}] >>`);
  jpegs.forEach((j, i) => {
    const p = 3 + i * 3, draw = 'q 419.53 0 0 595.28 0 0 cm /I Do Q';
    obj(p, `<< /Type /Page /Parent 2 0 R /MediaBox [${box}] /Resources << /XObject << /I ${p + 1} 0 R >> >> /Contents ${p + 2} 0 R >>`);
    obj(p + 1, `<< /Type /XObject /Subtype /Image /Width ${w} /Height ${h} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${j.length} >>\nstream\n`, j, '\nendstream');
    obj(p + 2, `<< /Length ${draw.length} >>\nstream\n${draw}\nendstream`);
  });
  const start = size, n = offsets.length;
  put(`xref\n0 ${n}\n0000000000 65535 f \n${offsets.slice(1).map(o => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}trailer\n<< /Size ${n} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF\n`);
  return { chunks, size };
}

async function loadImage(url) {
  const img = new Image();
  img.src = url;
  await img.decode();
  return img;
}

// entries: [{ date, label, text, photo }], oudste eerst.
export async function makeBook({ title, sub, entries, onPage = () => {} }) {
  await Promise.all([400, 700].map(w => document.fonts.load(font(40, w)))).catch(() => {});
  const canvas = document.createElement('canvas');
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext('2d'), pages = [];
  const measure = t => g.measureText(t).width;
  const blank = () => { g.fillStyle = '#ffffff'; g.fillRect(0, 0, W, H); g.textBaseline = 'alphabetic'; g.textAlign = 'left'; };
  const finish = async () => {
    if (pages.length) { g.fillStyle = SOFT; g.font = font(30); g.textAlign = 'center'; g.fillText(String(pages.length + 1), W / 2, H - 70); }
    const blob = await new Promise((ok, fail) => canvas.toBlob(b => (b ? ok(b) : fail(new Error('Geen bladzijde'))), 'image/jpeg', 0.86));
    pages.push(new Uint8Array(await blob.arrayBuffer()));
    onPage(pages.length);
    blank();
  };
  // Voorkant
  blank();
  g.fillStyle = '#e8e1f9'; g.fillRect(0, 0, W, H);
  g.fillStyle = INK; g.font = font(130, 700); g.textAlign = 'center';
  wrap(measure, title, W - 2 * M).forEach((l, i) => g.fillText(l, W / 2, 760 + i * 140));
  g.font = font(44); g.fillStyle = SOFT; g.fillText(sub, W / 2, 1010);
  await finish();

  let y = M + 40;
  const room = need => y + need <= BOTTOM;
  for (const e of entries) {
    let img = null;
    if (e.photo) try { img = await loadImage(e.photo); } catch { /* kapotte foto overslaan */ }
    let w = 0, h = 0;
    if (img) { const k = Math.min((W - 2 * M) / img.width, 980 / img.height); w = img.width * k; h = img.height * k; }
    // Datum en foto (of de eerste regels) blijven samen.
    if (y > M + 40 && !room(90 + (img ? h + 30 : 160))) { await finish(); y = M + 40; }
    g.textAlign = 'left'; g.fillStyle = INK; g.font = font(50, 700); g.fillText(e.date, M, y);
    if (e.label) { const x = M + measure(e.date) + 26; g.font = font(36); g.fillStyle = SOFT; g.fillText(e.label, x, y); }
    y += 46;
    if (img) { g.drawImage(img, M, y, w, h); y += h + 34; }
    g.font = font(40);
    for (const line of wrap(measure, e.text ?? '', W - 2 * M)) {
      if (!room(56)) { await finish(); y = M + 40; g.font = font(40); }
      g.fillStyle = INK; g.fillText(line, M, y + 40); y += 56;
    }
    y += 100;
  }
  await finish();
  const { chunks } = pdf(pages);
  return { blob: new Blob(chunks, { type: 'application/pdf' }), pages: pages.length };
}
