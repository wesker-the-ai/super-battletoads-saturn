/* Super Battletoads for the Sega Saturn: the patcher's core.
   Rebuilds the Saturn disc from the arcade board's ROMs (the user's own) and the patch, which is our program plus a
   recipe: how every file of the disc is laid out, and where each of the game's pictures, colours, sounds and texts goes.
   The pieces themselves are read from the ROMs, on the user's machine (sacar.js). Only whole numbers are used, so the
   result is the same, byte for byte, everywhere.
   Runs in the browser (worker.js) and in Node. No dependencies. */
(function (root) {
'use strict';
const need = (name, where) => { const m = (typeof require !== 'undefined') ? require(where) : root[name]; if (!m) throw new Error(name + ' is not loaded'); return m; };

/* ---------------- CRC-32 (zlib) ---------------- */
const CRC_T = new Int32Array(256);
for (let i = 0; i < 256; i++) { let c = i; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; CRC_T[i] = c; }
function crc32(buf, crc) {
  let c = (crc === undefined ? 0 : crc) ^ -1;
  for (let i = 0, n = buf.length; i < n; i++) c = CRC_T[(c ^ buf[i]) & 255] ^ (c >>> 8);
  return (c ^ -1) >>> 0;
}
const hex8 = v => (v >>> 0).toString(16).padStart(8, '0');
const le32 = (b, o) => (b[o] | b[o + 1] << 8 | b[o + 2] << 16 | b[o + 3] << 24) >>> 0;
const be32 = (b, o) => (b[o] << 24 | b[o + 1] << 16 | b[o + 2] << 8 | b[o + 3]) >>> 0;
const be16 = (b, o) => b[o] << 8 | b[o + 1];

/* the files of a ZIP (stored or deflated): -> [{ name, data }] */
async function unzip(z, inflateRaw) {
  const u16 = o => z[o] | z[o + 1] << 8, out = []; let e = z.length - 22;
  while (e >= 0 && !(z[e] === 0x50 && z[e + 1] === 0x4B && z[e + 2] === 5 && z[e + 3] === 6)) e--;
  if (e < 0) throw new Error('A ZIP file could not be read.');
  let p = le32(z, e + 16); const n = u16(e + 10);
  for (let i = 0; i < n; i++) {
    if (le32(z, p) !== 0x02014b50) break;
    const method = u16(p + 10), csize = le32(z, p + 20), nl = u16(p + 28), xl = u16(p + 30), cl = u16(p + 32), lh = le32(z, p + 42);
    let name = ''; for (let k = 0; k < nl; k++) name += String.fromCharCode(z[p + 46 + k]);
    const d0 = lh + 30 + u16(lh + 26) + u16(lh + 28), body = z.subarray(d0, d0 + csize);
    if (method === 0) out.push({ name, data: body.slice() }); else if (method === 8) out.push({ name, data: await inflateRaw(body) });
    p += 46 + nl + xl + cl;
  }
  return out;
}

/* ---------------- MODE1/2352 sectors (Redump style): sync, header, EDC, ECC ---------------- */
const SEC = 2352, EDC_T = new Uint32Array(256), ECC_F = new Uint8Array(256), ECC_B = new Uint8Array(256);
for (let i = 0; i < 256; i++) {
  let e = i; for (let k = 0; k < 8; k++) e = (e >>> 1) ^ (e & 1 ? 0xD8018001 : 0); EDC_T[i] = e >>> 0;
  const j = (i << 1) ^ (i & 0x80 ? 0x11D : 0); ECC_F[i] = j & 255; ECC_B[i ^ (j & 255)] = i;
}
function eccPart(s, o, major, minor, mmult, minc, out) {
  const size = major * minor;
  for (let mj = 0; mj < major; mj++) {
    let idx = (mj >> 1) * mmult + (mj & 1), a = 0, b = 0;
    for (let mn = 0; mn < minor; mn++) { const t = s[o + 12 + idx]; idx += minc; if (idx >= size) idx -= size; a ^= t; b ^= t; a = ECC_F[a]; }
    a = ECC_B[ECC_F[a] ^ b]; s[o + out + mj] = a; s[o + out + mj + major] = a ^ b;
  }
}
const bcd = v => ((v / 10 | 0) << 4) | (v % 10);
function mode1Sector(s, o, lba, data, d0) {   // writes 2352 bytes at s[o], from data[d0..d0+2048]
  s[o] = 0; for (let i = 1; i < 11; i++) s[o + i] = 255; s[o + 11] = 0;
  const a = lba + 150, m = Math.floor(a / 4500), r = a % 4500;
  s[o + 12] = bcd(m); s[o + 13] = bcd(Math.floor(r / 75)); s[o + 14] = bcd(r % 75); s[o + 15] = 1;
  s.set(data.subarray(d0, d0 + 2048), o + 16);
  let e = 0; for (let i = 0; i < 2064; i++) e = EDC_T[(e ^ s[o + i]) & 255] ^ (e >>> 8);
  s[o + 2064] = e & 255; s[o + 2065] = (e >>> 8) & 255; s[o + 2066] = (e >>> 16) & 255; s[o + 2067] = e >>> 24;
  for (let i = 2068; i < 2076; i++) s[o + i] = 0;
  eccPart(s, o, 86, 24, 2, 86, 0x81C); eccPart(s, o, 52, 43, 86, 88, 0x8C8);
}

/* ---------------- the ROMs ---------------- */
/* files: [{ name, data }] as given (ZIPs are opened) -> { name in the patch: Uint8Array }. Told apart by their CRC-32 */
async function openRoms(files, want, inflateRaw) {
  const by = {}, seen = [];
  const see = (name, d) => { const c = hex8(crc32(d)); by[c] = d; seen.push(name + ' (' + c.toUpperCase() + ')'); };
  for (const f of files) {
    const d = f.data;
    if (d.length > 4 && d[0] === 0x50 && d[1] === 0x4B && d[2] === 3 && d[3] === 4) for (const e of await unzip(d, inflateRaw)) see(e.name, e.data);
    else see(f.name, d);
  }
  const out = {}, lack = [];
  for (const r of want) if (by[r.crc32]) out[r.name] = by[r.crc32]; else lack.push(r.name + ' (CRC-32 ' + r.crc32.toUpperCase() + ')');
  if (lack.length) throw new Error('Not found in what you gave: ' + lack.join(', ') + '. The patch needs the MAME set "btoads" as it is, btoads.zip' + (want.some(r => r.name === 'bsmt2000.bin') ? ', and the one of its sound chip, bsmt2000.zip.' : '.'));
  return out;
}
/* the main program's memory: its two chips, 16 bits of one and 16 of the other */
function mainRom(a, b) {
  const o = new Uint8Array(a.length * 2);
  for (let i = 0, j = 0; i < a.length; i += 2, j += 4) { o[j] = a[i]; o[j + 1] = a[i + 1]; o[j + 2] = b[i]; o[j + 3] = b[i + 1]; }
  return o;
}

/* ---------------- putting the pieces in a file ---------------- */
const P11 = [0, 0, 1, 2, 2, 3, 4, 5, 5, 6, 7], COL11 = new Uint16Array(704);
for (let i = 0; i < 704; i++) COL11[i] = 8 * Math.floor(i / 11) + P11[i % 11];       // 8 dots of the arcade, 11 of the Saturn's
const bad = t => { throw new Error('The patch and the pieces do not go together (' + t + '). Please report this.'); };

/* LZSS as the game unpacks it: a byte of flags for every 8 items (lowest bit first: 1, a byte as it is; 0, two bytes: how far
   back, less 1, in 12 bits, and how long, less 3, in 4). best: 0, the longest of the last 48 strings with the same three
   bytes, wherever there is one (how the port's own tools packed it); 1, the shortest coding there is */
function lzss(d, best) {
  const n = d.length, out = new Uint8Array(n + (n >> 3) + 2), L = new Uint8Array(n), O = new Uint16Array(n), head = new Map(), prev = new Int32Array(n);
  const key = i => d[i] | d[i + 1] << 8 | d[i + 2] << 16, add = i => { if (i + 3 <= n) { const k = key(i), h = head.get(k); prev[i] = h === undefined ? -1 : h; head.set(k, i); } };
  const find = (i, tries) => {
    if (i + 3 > n) return;
    const h = head.get(key(i)); if (h === undefined) return;
    let bl = 0, bo = 0; const mx = Math.min(18, n - i);
    for (let j = h, k = tries; j >= 0 && k > 0 && i - j <= 4096; j = prev[j], k--) { let l = 3; while (l < mx && d[j + l] === d[i + l]) l++; if (l > bl) { bl = l; bo = i - j; if (l === 18) break; } }
    L[i] = bl; O[i] = bo;
  };
  if (best) {
    for (let i = 0; i < n; i++) { find(i, 4096); add(i); }
    const c = new Uint32Array(n + 1);                                        // bits from here to the end
    for (let i = n - 1; i >= 0; i--) { let b = 9 + c[i + 1], l = 0; for (let k = L[i]; k >= 3; k--) if (17 + c[i + k] < b) { b = 17 + c[i + k]; l = k; } c[i] = b; L[i] = l; }
  }
  let o = 0;
  for (let i = 0; i < n;) {
    const f = o++; let fl = 0;
    for (let bit = 0; bit < 8 && i < n; bit++) {
      if (!best) find(i, 48);
      if (L[i] >= 3) { const v = (O[i] - 1) << 4 | (L[i] - 3), e = i + L[i]; out[o++] = v >> 8; out[o++] = v & 255; for (; i < e; i++) if (!best) add(i); }
      else { fl |= 1 << bit; out[o++] = d[i]; if (!best) add(i); i++; }
    }
    out[f] = fl;
  }
  return out.slice(0, o);
}
/* a background's picture, cut in tiles of 8 x 8 (each different one once, as they come) and its map */
function tiles(pix, w, h) {
  const ids = new Map(), tl = [], mp = [];
  for (let y = 0; y < h; y += 8) for (let x = 0; x < w; x += 8) {
    const t = new Uint8Array(64); for (let j = 0; j < 8; j++) t.set(pix.subarray((y + j) * w + x, (y + j) * w + x + 8), j * 8);
    let k = ''; for (let j = 0; j < 64; j++) k += String.fromCharCode(t[j]);
    let id = ids.get(k); if (id === undefined) { id = tl.length; ids.set(k, id); tl.push(t); }
    mp.push(id);
  }
  return { mp, tl };
}
class Out {
  constructor() { this.b = new Uint8Array(1 << 16); this.n = 0; }
  room(n) { if (this.n + n > this.b.length) { const o = new Uint8Array(Math.max(this.b.length * 2, this.n + n)); o.set(this.b); this.b = o; } }
  u8(v) { this.room(1); this.b[this.n++] = v; }
  u16(v) { this.room(2); this.b[this.n++] = v >> 8; this.b[this.n++] = v & 255; }
  u32(v) { this.u16(v >>> 16); this.u16(v & 65535); }
  put(d) { this.room(d.length); this.b.set(d, this.n); this.n += d.length; }
  align4() { while (this.n & 3) this.u8(0); }
  done() { return this.b.slice(0, this.n); }
}
function background(kind, pix, wt, ht, wrap, pw) {
  const { mp, tl } = tiles(pix, wt * 8, ht * 8), o = new Out();
  const head = m => { for (const c of m) o.u8(c.charCodeAt(0)); o.u16(wt); o.u16(ht); o.u16(tl.length); o.u16(wrap); o.u32(pw); };
  if (kind === 'BG00') { head('BG00'); for (const v of mp) o.u16(v); for (const t of tl) o.put(t); return o.done(); }
  if (kind === 'B12') {
    if (tl.length >= 4096) bad('too many tiles');
    const bw = (wt + 3) >> 2, bh = (ht + 3) >> 2, blk = new Map(), tab = [], data = new Out();
    for (let by = 0; by < bh; by++) for (let bx = 0; bx < bw; bx++) {
      const e = []; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const y = by * 4 + j, x = bx * 4 + i; e.push(y < ht && x < wt ? mp[y * wt + x] : 0); }
      const k = e.join(); let id = blk.get(k);
      if (id === undefined) { id = blk.size; blk.set(k, id); for (let j = 0; j < 16; j += 2) { const a = e[j], c = e[j + 1]; data.u8(a >> 4); data.u8(((a & 15) << 4) | (c >> 8)); data.u8(c & 255); } }
      tab.push(id);
    }
    data.align4(); const tb = (tab.length * 2 + 3) & ~3, boff = 28 + tb;
    head('BG00'); o.u32(boff + data.n); o.u16(bw); o.u16(bh); o.u32(boff); for (const v of tab) o.u16(v); while (o.n < boff) o.u8(0);
    o.put(data.done()); for (const t of tl) o.put(t); return o.done();
  }
  /* BGZ1: each tile the shortest way: its bank of 16 colours and 32 bytes, FE and LZSS, or FF and as it is */
  head('BGZ1'); for (const v of mp) o.u16(v); o.align4();
  const data = new Out(), off = [];
  for (const t of tl) {
    off.push(data.n);
    const z = lzss(t, 1), one = t.every(v => v >> 4 === t[0] >> 4);
    if (z.length < (one ? 32 : 64)) { data.u8(0xFE); data.put(z); }
    else if (one) { data.u8(t[0] >> 4); for (let k = 0; k < 64; k += 2) data.u8((t[k] & 15) << 4 | (t[k + 1] & 15)); }
    else { data.u8(0xFF); data.put(t); }
  }
  for (const v of off) o.u32(v); o.put(data.done()); return o.done();
}
/* a file of pictures packed one by one (SPZ1): f, its head, with the frames' places at 0; list: [piece, frame...] in the
   order they go in */
function pictures(f, list, best, pz) {
  const o = new Out();
  for (const g of list) {
    while (o.n & 1) o.u8(0);
    for (let k = 1; k < g.length; k++) { const q = 16 + g[k] * 16; f[q] = o.n >>> 24; f[q + 1] = o.n >> 16 & 255; f[q + 2] = o.n >> 8 & 255; f[q + 3] = o.n & 255; }
    if (g[0] >= 0) o.put(lzss(pz(g[0]), best));
  }
  const d = o.done(), r = new Uint8Array(f.length + d.length); r.set(f); r.set(d, f.length); return r;
}
/* a file of the disc: f, its form (ours), changed in place; ops, what goes where; pz(i), a piece; rom(name), a ROM */
function fill(f, ops, pz, rom) {
  for (const op of ops) {
    if (op[0] === 'd') { const d = pz(op[3]); if (d.length !== op[2]) bad('size'); f.set(d, op[1]); }
    else if (op[0] === 's') f = pictures(f, op[2], op[1], pz);
    else if (op[0] === 'e') {
      const d = pz(op[3]), h = d.length / 512; if (h * 704 !== op[2]) bad('lines');
      for (let y = 0, o = op[1]; y < h; y++) for (let x = 0; x < 704; x++) f[o++] = d[y * 512 + COL11[x]];
    } else if (op[0] === 'c') {                      // the calls' words and hand, cut from the whole picture as they come in
      op[3].forEach((u, k) => {
        if (u[0] === '0') return;
        const o = op[1] + 66 * k, d = pz(u[1]), col = f[o] * 8, row = f[o + 1] * 8;     // whole ('e'), or what is seen so far:
        const x0 = u[0] === 'q' ? u[2] : 0, x1 = u[0] === 'q' ? u[3] : 8, y0 = u[0] === 'q' ? u[4] : 0, y1 = u[0] === 'q' ? u[5] : 8;   // a rectangle
        const a = u[0] === 'l' ? u[2] : 0, b = u[0] === 'l' ? u[3] : 0, c = u[0] === 'l' ? u[4] : 1;                                    // or one side of a line
        for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) if (a * x + b * y < c) f[o + 2 + y * 8 + x] = d[(row + y) * 512 + col + x];
      });
    } else if (op[0] === 'r') {                      // a table of the arcade's program, as it is or turned round
      const r = rom(op[3]), n = op[4] === 0 ? 1 : op[4] * 2;
      for (let i = 0; i < op[2]; i++) { const q = op[5] + i; f[op[1] + i] = r[n === 1 ? q : q - q % n + n - 1 - q % n]; }
    } else if (op[0] === 'b') f = background(op[1], pz(op[6]), op[2], op[3], op[4], op[5]);
    else throw new Error('Unknown operation ' + op[0] + ': this patch needs a newer patcher.');
  }
  return f;
}
/* the packed files: 'DFL1', the length and DEFLATE */
function pack(d) {
  const c = need('SBTDeflate', './sbtdeflate.js').deflateRaw(d), o = new Uint8Array(c.length + 8);
  o[0] = 0x44; o[1] = 0x46; o[2] = 0x4C; o[3] = 0x31; o[4] = d.length >>> 24; o[5] = (d.length >> 16) & 255; o[6] = (d.length >> 8) & 255; o[7] = d.length & 255; o.set(c, 8);
  return o;
}
/* every file of the disc -> [{ name, data }], in the disc's order */
function buildFiles(rec, forms, getPiece, roms, step) {
  const main = mainRom(roms['btc0-p0.u120'], roms['btc0-p1.u121']), rom = n => n === 'main' ? main : roms[n];
  const pz = i => { const p = rec.piezas[i], d = p[0] ? getPiece(p[0]) : forms.subarray(p[1], p[1] + p[2]); if (!d) throw new Error('A piece of the game is missing: ' + p[0] + '. Please report this.'); return d; };
  return rec.orden.map((name, i) => {
    if (step) step(i / rec.orden.length);
    const p = rec.partes[name], crudo = fill(forms.slice(p.forma[0], p.forma[0] + p.forma[1]), p.ops, pz, rom);
    if (p.crudo && (crudo.length !== p.crudo[0] || hex8(crc32(crudo)) !== p.crudo[1])) throw new Error(name + ' did not come out as it should. Please report this.');
    return { name, data: p.env ? pack(crudo) : crudo };
  });
}
/* the data track (2048 bytes a sector): head, the first sectors (ours: the program that starts it and the directory) */
function layOut(head, files, size) {
  const iso = new Uint8Array(size); iso.set(head); let o = head.length;
  for (const f of files) { iso.set(f.data, o); o += (f.data.length + 2047) & ~2047; }
  return iso;
}

/* ---------------- the patch file ----------------
   'SBTSATPATCH1\n', u32 (little endian) length of the manifest, the manifest (JSON), and one DEFLATE stream with the recipe
   (JSON), the files' forms and the disc's first sectors. Every byte that comes from the game is at zero in the forms. */
const MAGIC = 'SBTSATPATCH1\n';
function parsePatch(u8) {
  for (let i = 0; i < MAGIC.length; i++) if (u8[i] !== MAGIC.charCodeAt(i)) throw new Error('This is not a Super Battletoads patch file.');
  const p = MAGIC.length, n = le32(u8, p), man = JSON.parse(new TextDecoder().decode(u8.subarray(p + 4, p + 4 + n)));
  if (man.format !== 1) throw new Error('This patch needs a newer patcher.');
  return { man, body: u8.subarray(p + 4 + n) };
}
/* ---------------- the whole job ----------------
   patchU8: the patch; files: [{ name, data }] the ROMs (a ZIP or loose); sacar(roms, avisa) -> { piezas, pistas };
   inflateRaw(u8) -> Promise<Uint8Array>; sink: { open(name, size, crc) -> Promise<{ write(u8), close() }> };
   log(text), progress(fraction, text). Every file made is checked against the patch's CRC-32. */
async function run(patchU8, files, sacar, inflateRaw, sink, log, progress) {
  const { man, body } = parsePatch(patchU8), step = (f, t) => progress && progress(f, t);
  log('Checking your ROMs...'); step(0, 'Checking your ROMs');
  const roms = await openRoms(files, man.roms, inflateRaw);
  log('ROMs OK: ' + man.roms.map(r => r.name).join(', ') + '.');
  log('Reading the game: pictures, colours, sounds and music...');
  /* (sacar() names each thing it does: every new one takes a part of what is left of the bar, the sounds most of it) */
  const part = (from, to, text) => {
    let what = null, at = from, lo = from, hi = to;
    return (t, a, b) => {
      const slow = /efecto|sonido|pista/i.test(t);
      if (t !== what) { what = t; lo = at; hi = lo + (to - lo) * (slow ? 0.95 : 0.3); }
      at = Math.max(at, lo + (hi - lo) * (b ? Math.min(1, a / b) : 0)); step(at, slow && !text ? 'Recording the sound effects' : text || 'Reading the game');
    };
  };
  const got = await sacar(roms, part(0.02, 0.5));
  const piece = k => got.piezas instanceof Map ? got.piezas.get(k) : got.piezas[k];
  log('Building the data track...');
  const blob = await inflateRaw(body); if (blob.length !== man.blob.size || hex8(crc32(blob)) !== man.blob.crc32) throw new Error('The patch file is damaged.');
  const cut = r => blob.subarray(r[0], r[0] + r[1]), rec = JSON.parse(new TextDecoder().decode(cut(man.blob.recipe)));
  const made = buildFiles(rec, cut(man.blob.forms), piece, roms, f => step(0.5 + 0.08 * f, 'Building the data track'));
  const iso = layOut(cut(man.blob.head), made, man.out.iso.size);
  /* The files, as Redump names and lays out a disc: the data track as raw sectors (MODE1/2352, with their checks), every
     audio track with its two seconds of silence in front, and the cue sheet for them. */
  const title = man.title, name = t => title + ' (Track ' + t + ').bin';
  const put = async (fname, bytes, want, what, make) => {
    if (bytes.length !== want.size || hex8(crc32(bytes)) !== want.crc32) throw new Error(what + ' does not match (CRC-32). Please report this.');
    const d = make(bytes), w = await sink.open(fname, d.length, hex8(crc32(d)));
    for (let o = 0; o < d.length; o += 1 << 22) await w.write(d.subarray(o, Math.min(d.length, o + (1 << 22)))); await w.close(); log(what + ' OK.');
  };
  step(0.58, 'Writing the disc');
  await put(name('01'), iso, man.out.iso, 'Track 01', d => { const n = d.length / 2048, r = new Uint8Array(n * SEC); for (let k = 0; k < n; k++) mode1Sector(r, k * SEC, k, d, k * 2048); return r; });
  let cue = 'FILE "' + name('01') + '" BINARY\r\n  TRACK 01 MODE1/2352\r\n    INDEX 01 00:00:00\r\n';
  const nt = Object.keys(man.out.tracks).sort(), all = nt.reduce((s, t) => s + man.out.tracks[t].size, 0) || 1; let at = 0;
  for (const t of nt) {
    const from = 0.6 + 0.4 * at / all, to = 0.6 + 0.4 * (at += man.out.tracks[t].size) / all;
    let d = got.pistas && got.pistas[+t]; if (typeof d === 'function') d = await d(part(from, from + 0.9 * (to - from), 'Recording the music: track ' + (+t) + ' of ' + (nt.length + 1)));    // (a track may be made when its turn comes)
    if (!d) throw new Error('Track ' + t + ' is missing. Please report this.');
    if (man.out.tracks[t].lay) d = layTrack(d, man.out.tracks[t].lay);
    step(from + 0.9 * (to - from), 'Writing the disc');
    await put(name(t), d, man.out.tracks[t], 'Track ' + t, x => x);        // (its silence is in it already)
    cue += 'FILE "' + name(t) + '" BINARY\r\n  TRACK ' + t + ' AUDIO\r\n    INDEX 00 00:00:00\r\n    INDEX 01 00:02:00\r\n';
  }
  const cb = new TextEncoder().encode(cue), cw = await sink.open(title + '.cue', cb.length, hex8(crc32(cb))); await cw.write(cb); await cw.close();
  step(1, 'Done');
  return { title };
}

/* A track longer than its recording: `lead` frames more of silence after its two seconds, and then stretches of the recording,
   [from, to) in frames, one after another, each mixed with the end of the one before over `mix` frames. They meet where the
   tune is back at the same place, so it goes on as the arcade's does, without a break; the last `fade` frames die away. */
function layTrack(rec, lay) {
  const src = new Int16Array(rec.buffer, rec.byteOffset, rec.length >> 1), P = 176400, { lead, mix, fade, cuts } = lay;
  const frames = cuts.reduce((s, c) => s + c[1] - c[0], lead), out = new Uint8Array(P * 2 + frames * 4), o = new Int16Array(out.buffer);
  let w = P + lead * 2, last = -1;
  for (const [a, b] of cuts) {
    o.set(src.subarray(P + a * 2, P + b * 2), w);
    if (last >= 0) for (let i = 0; i < mix * 2; i++) { const k = i >> 1; o[w + i] = Math.floor((src[P + last * 2 + i] * (mix - k) + o[w + i] * k) / mix); }
    w += (b - a) * 2; last = b;
  }
  for (let i = 0; i < fade * 2; i++) { const p = o.length - fade * 2 + i; o[p] = Math.floor(o[p] * (fade - 1 - (i >> 1)) / fade); }
  return out;
}

/* two extractors as one: the second's pieces are the ones the first does not have; and then (compone.js) the pictures made
   of others */
const both = (a, b, compone) => !b && !compone ? a : async (roms, avisa) => {
  const r = await a(roms, avisa); if (!(r.piezas instanceof Map)) r.piezas = new Map(Object.entries(r.piezas));
  if (b) { const q = await b(roms, avisa); for (const [k, v] of q.piezas) if (!r.piezas.has(k)) { r.piezas.set(k, v); if (q.medidas && q.medidas[k]) (r.medidas = r.medidas || {})[k] = q.medidas[k]; } }
  if (compone) { r.montadas = compone(r.piezas); r.medidas = Object.assign(r.medidas || {}, r.montadas.medidas); }
  return r;
};

const api = { crc32, hex8, unzip, mode1Sector, lzss, openRoms, mainRom, fill, pack, buildFiles, layOut, parsePatch, run, both, layTrack, MAGIC, SEC };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SBTPatch = api;
})(typeof self !== 'undefined' ? self : this);
