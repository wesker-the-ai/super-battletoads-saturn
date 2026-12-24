/* Super Battletoads for the Sega Saturn, the patcher: a DEFLATE (RFC 1951) compressor of its own. Browsers can compress
   too, but each in its way; this one gives the same bytes on every machine, so the disc can be checked.
   Hash chains of three bytes, lazy matching, blocks of 32768 symbols with the cheapest of the three kinds of code. */
(function (root) {
'use strict';
const LB = [3, 4, 5, 6, 7, 8, 9, 10, 11, 13, 15, 17, 19, 23, 27, 31, 35, 43, 51, 59, 67, 83, 99, 115, 131, 163, 195, 227, 258];
const LX = [0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 0];
const DB = [1, 2, 3, 4, 5, 7, 9, 13, 17, 25, 33, 49, 65, 97, 129, 193, 257, 385, 513, 769, 1025, 1537, 2049, 3073, 4097, 6145, 8193, 12289, 16385, 24577];
const DX = [0, 0, 0, 0, 1, 1, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11, 12, 12, 13, 13];
const LS = new Uint8Array(259), DS = new Uint8Array(512);         // length -> its symbol; distance -> its symbol (in two halves)
for (let i = 0; i < 29; i++) for (let l = LB[i]; l < (i === 28 ? 259 : LB[i + 1]); l++) LS[l] = i;
LS[258] = 28;
for (let i = 0; i < 30; i++) for (let d = DB[i]; d < (i === 29 ? 32769 : DB[i + 1]); d++) if (d <= 256) DS[d - 1] = i; else DS[256 + ((d - 1) >> 7)] = i;
const dsym = d => d <= 256 ? DS[d - 1] : DS[256 + ((d - 1) >> 7)];
const CO = [16, 17, 18, 0, 8, 7, 9, 6, 10, 5, 11, 4, 12, 3, 13, 2, 14, 1, 15];

/* lengths of a prefix code for these frequencies, none over max: the plain least-redundancy code (Moffat and Katajainen's
   way, in place), and then the ones too long brought back */
function lengths(freq, n, max) {
  const len = new Uint8Array(n), used = [];
  for (let i = 0; i < n; i++) if (freq[i]) used.push(i);
  const m = used.length;
  if (m === 0) return len;
  if (m === 1) { len[used[0]] = 1; return len; }
  used.sort((a, b) => freq[a] - freq[b] || a - b);
  const a = new Float64Array(m); for (let i = 0; i < m; i++) a[i] = freq[used[i]];
  a[0] += a[1]; let r = 0, s = 2;
  for (let nx = 1; nx < m - 1; nx++) {
    if (s >= m || a[r] < a[s]) { a[nx] = a[r]; a[r++] = nx; } else a[nx] = a[s++];
    if (s >= m || (r < nx && a[r] < a[s])) { a[nx] += a[r]; a[r++] = nx; } else a[nx] += a[s++];
  }
  a[m - 2] = 0; for (let nx = m - 3; nx >= 0; nx--) a[nx] = a[a[nx]] + 1;
  let av = 1, us = 0, dp = 0, rt = m - 2, nx = m - 1;
  while (av > 0) {
    while (rt >= 0 && a[rt] === dp) { us++; rt--; }
    while (av > us) { a[nx--] = dp; av--; }
    av = 2 * us; dp++; us = 0;
  }
  const cnt = new Int32Array(65); for (let i = 0; i < m; i++) cnt[a[i]]++;
  for (let i = max + 1; i < 65; i++) { cnt[max] += cnt[i]; cnt[i] = 0; }
  let tot = 0; for (let i = max; i > 0; i--) tot += cnt[i] * 2 ** (max - i);
  while (tot !== 2 ** max) { cnt[max]--; for (let i = max - 1; i > 0; i--) if (cnt[i]) { cnt[i]--; cnt[i + 1] += 2; break; } tot--; }
  for (let i = 1, j = m; i <= max; i++) for (let k = cnt[i]; k > 0; k--) len[used[--j]] = i;
  return len;
}
function codes(len) {       // the codes, already turned round (they go in from the high bit)
  const n = len.length, bl = new Uint16Array(16), nc = new Uint16Array(17), c = new Uint16Array(n);
  for (let i = 0; i < n; i++) bl[len[i]]++;
  bl[0] = 0; let k = 0; for (let b = 1; b <= 15; b++) { k = (k + bl[b - 1]) << 1; nc[b] = k; }
  for (let i = 0; i < n; i++) if (len[i]) { let v = nc[len[i]]++, r = 0; for (let b = 0; b < len[i]; b++) { r = (r << 1) | (v & 1); v >>= 1; } c[i] = r; }
  return c;
}
const FL = new Uint8Array(288).fill(8), FD = new Uint8Array(30).fill(5);
for (let i = 144; i < 256; i++) FL[i] = 9; for (let i = 256; i < 280; i++) FL[i] = 7;
const FLC = codes(FL), FDC = codes(FD);

function deflateRaw(src) {
  const N = src.length; let out = new Uint8Array(Math.max(64, (N >> 1) + 64)), op = 0, bb = 0, bn = 0;
  const grow = n => { if (op + n > out.length) { const o = new Uint8Array(Math.max(out.length * 2, op + n)); o.set(out); out = o; } };
  const put = (v, n) => { bb |= v << bn; bn += n; while (bn >= 8) { out[op++] = bb & 255; bb >>>= 8; bn -= 8; } };     // n <= 16, bn < 8
  const TOK = 32768, tl = new Uint16Array(TOK), td = new Uint16Array(TOK), W = 32768, WM = W - 1, CH = 1024;
  const head = new Int32Array(32768).fill(-1), prev = new Int32Array(W);
  const hash = p => ((src[p] << 10) ^ (src[p + 1] << 5) ^ src[p + 2]) & 32767;
  let nt = 0, from = 0;
  function block(end, last) {
    const lf = new Uint32Array(286), df = new Uint32Array(30); lf[256] = 1; let xb = 0;
    for (let i = 0; i < nt; i++) if (td[i]) { const l = LS[tl[i]], d = dsym(td[i]); lf[257 + l]++; df[d]++; xb += LX[l] + DX[d]; } else lf[tl[i]]++;
    const ll = lengths(lf, 286, 15), dl = lengths(df, 30, 15);
    if (!df.some(v => v)) dl[0] = 1;
    let nl = 286; while (nl > 257 && !ll[nl - 1]) nl--; let nd = 30; while (nd > 1 && !dl[nd - 1]) nd--;
    const all = new Uint8Array(nl + nd); all.set(ll.subarray(0, nl)); all.set(dl.subarray(0, nd), nl);
    const rl = [], cf = new Uint32Array(19);
    for (let i = 0; i < all.length;) {
      const v = all[i]; let k = 1; while (i + k < all.length && all[i + k] === v) k++; i += k;
      if (v === 0) { while (k >= 11) { const c = Math.min(k, 138); rl.push([18, c - 11, 7]); cf[18]++; k -= c; } if (k >= 3) { rl.push([17, k - 3, 3]); cf[17]++; k = 0; } }
      else { rl.push([v, 0, 0]); cf[v]++; k--; while (k >= 3) { const c = Math.min(k, 6); rl.push([16, c - 3, 2]); cf[16]++; k -= c; } }
      while (k-- > 0) { rl.push([v, 0, 0]); cf[v]++; }
    }
    const cl = lengths(cf, 19, 7); let nc = 19; while (nc > 4 && !cl[CO[nc - 1]]) nc--;
    let dyn = 17 + nc * 3 + xb, fix = 3 + xb; for (const t of rl) dyn += cl[t[0]] + t[2];
    for (let i = 0; i < 286; i++) { dyn += lf[i] * ll[i]; fix += lf[i] * FL[i]; } for (let i = 0; i < 30; i++) { dyn += df[i] * dl[i]; fix += df[i] * 5; }
    const n = end - from, sto = (Math.ceil(n / 65535) || 1) * 40 + n * 8;
    if (sto <= dyn && sto <= fix) {
      let p = from; do {
        const c = Math.min(65535, end - p); grow(c + 16); put(last && p + c === end ? 1 : 0, 1); put(0, 2); if (bn) put(0, 8 - bn);
        out[op++] = c & 255; out[op++] = c >> 8; out[op++] = ~c & 255; out[op++] = (~c >> 8) & 255; out.set(src.subarray(p, p + c), op); op += c; p += c;
      } while (p < end);
    } else {
      grow((Math.min(dyn, fix) >> 3) + 64); put(last ? 1 : 0, 1);
      let L = FL, D = FD, LC = FLC, DC = FDC;
      if (dyn < fix) {
        put(2, 2); put(nl - 257, 5); put(nd - 1, 5); put(nc - 4, 4); for (let i = 0; i < nc; i++) put(cl[CO[i]], 3);
        const cc = codes(cl); for (const t of rl) { put(cc[t[0]], cl[t[0]]); if (t[2]) put(t[1], t[2]); }
        L = ll; D = dl; LC = codes(ll); DC = codes(dl);
      } else put(1, 2);
      for (let i = 0; i < nt; i++) {
        if (!td[i]) { put(LC[tl[i]], L[tl[i]]); continue; }
        const l = LS[tl[i]], d = dsym(td[i]); put(LC[257 + l], L[257 + l]); if (LX[l]) put(tl[i] - LB[l], LX[l]);
        put(DC[d], D[d]); if (DX[d]) put(td[i] - DB[d], DX[d]);
      }
      put(LC[256], L[256]);
    }
    nt = 0; from = end;
  }
  const best = [0, 0];
  function find(p, atleast) {            // the longest string before p that goes on like it; the nearest of the longest
    let l = atleast, d = 0, c = head[hash(p)], k = CH; const lim = Math.max(0, p - W), mx = Math.min(258, N - p);
    if (l >= mx) { best[0] = 0; return; }
    while (c >= lim && c >= 0 && k-- > 0) {
      if (src[c + l] === src[p + l] && src[c] === src[p]) { let n = 0; while (n < mx && src[c + n] === src[p + n]) n++; if (n > l) { l = n; d = p - c; if (n === mx) break; } }
      const q = prev[c & WM]; if (q >= c) break; c = q;
    }
    best[0] = d ? l : 0; best[1] = d;
  }
  const add = p => { if (p + 2 < N) { const h = hash(p); prev[p & WM] = head[h]; head[h] = p; } };
  let p = 0, hl = 0, hd = 0, held = false;             // held: the byte before p waits, with a match of hl from it
  while (p < N) {
    let l = 0, d = 0;
    if (p + 2 < N && hl < 258) { find(p, Math.max(2, hl)); l = best[0]; d = best[1]; if (l === 3 && d > 4096) l = 0; }
    if (held && hl >= 3 && l <= hl) {                  // the one before is as good: it goes
      tl[nt] = hl; td[nt++] = hd; const end = p - 1 + hl; for (; p < end; p++) add(p); held = false; hl = 0;
      if (nt === TOK) block(p, p === N);
      continue;
    }
    if (held) { tl[nt] = src[p - 1]; td[nt++] = 0; if (nt === TOK) block(p, false); }
    add(p); held = true; hl = l; hd = d; p++;
  }
  if (held) { if (hl >= 3) { tl[nt] = hl; td[nt++] = hd; } else { tl[nt] = src[p - 1]; td[nt++] = 0; } }
  if (nt || from < N || N === 0) block(N, true); else if (op === 0) block(N, true);
  if (bn) { grow(1); out[op++] = bb & 255; }
  return out.slice(0, op);
}
const api = { deflateRaw };
if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.SBTDeflate = api;
})(typeof self !== 'undefined' ? self : this);
