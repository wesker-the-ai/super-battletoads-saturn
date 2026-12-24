/* The patcher's worker: runs the core (sbtpatch.js and its parts) off the page's thread. Files are written by the page:
   each write waits for the page's acknowledgement, so memory stays small whatever the disk's speed. */
importScripts('sbtdeflate.js', 'sacar.js', 'sacar2.js', 'compone.js', 'sbtpatch.js');
let pending = null;
onmessage = async (ev) => {
  const m = ev.data;
  if (m.type === 'ack') { const p = pending; pending = null; if (p) p(); return; }
  if (m.type !== 'start') return;
  const ask = (msg, transfer) => new Promise((res) => { pending = res; postMessage(msg, transfer || []); });
  const sink = {
    open: async (name, size, crc) => {
      await ask({ type: 'open', name, size, crc });
      return { write: (u8) => { const c = u8.slice(); return ask({ type: 'write', data: c }, [c.buffer]); }, close: () => ask({ type: 'close' }) };
    }
  };
  const inflateRaw = async (u8) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
  try {
    const files = []; for (const f of m.files) files.push({ name: f.name, data: new Uint8Array(await f.arrayBuffer()) });
    const r = await SBTPatch.run(m.patch, files, SBTPatch.both(self.sacar, self.sacar2, SBTCompone.compone), inflateRaw, sink, (t) => postMessage({ type: 'log', text: t }), (f, t) => postMessage({ type: 'progress', f, text: t }));
    postMessage({ type: 'done', folder: r.title });
  } catch (e) { postMessage({ type: 'error', text: e && e.message ? e.message : String(e) }); }
};
