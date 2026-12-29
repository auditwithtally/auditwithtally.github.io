// Keeps the installed Tally on the computer, so that it opens without internet. scripts/web.mjs fills in the list of files with their fingerprints.
// A new version is fetched beside the one in use and waits. It takes over when the person asks for it, or after every window was closed.
const FILES = {
  "./": [
    "text/html; charset=utf-8",
    "437e7653a3eed458e8652f7df8b2cbc0c76969c143063ed227b50e8209c0b0fd"
  ],
  "./manifest.webmanifest": [
    "application/manifest+json",
    "b5479fbbf80dbb4209aa4916660a09987ec151d5d3097b1ef693f6d1cf025afe"
  ],
  "./icon-192.png": [
    "image/png",
    "6005fc470ccb7b797bd3aa15956635a04d45da750c800261260cb2e02aec0621"
  ],
  "./icon-512.png": [
    "image/png",
    "03e173d548ecae7a503806695da2d5f9ebb7386af88118208674accd23dd8c09"
  ],
  "./icon-full.png": [
    "image/png",
    "382016be089f60cb049e6209ae302d2aac07061a261513cde6843b043676d7ad"
  ]
}; // path: [type, SHA-256]
const CACHE = 'tally-98c825c18fbcc324';

const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
/** Fetched past every cache and compared with its fingerprint: a half-copied website never becomes the app. */
async function take(path) {
  const [type, print] = FILES[path], r = await fetch(path, { cache: 'reload', credentials: 'omit' }), body = await r.arrayBuffer();
  if (!r.ok || hex(await crypto.subtle.digest('SHA-256', body)) !== print) throw new Error(`${path} is not complete`);
  return new Response(body, { headers: { 'content-type': type, 'x-content-type-options': 'nosniff', ...(path === './' && { 'content-security-policy': "frame-ancestors 'none'", 'x-frame-options': 'DENY' }) } });
}
addEventListener('install', e => e.waitUntil((async () => {
  const all = await Promise.all(Object.keys(FILES).map(async p => [p, await take(p)])), c = await caches.open(CACHE);
  for (const [p, r] of all) await c.put(p, r);
})()));
addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('tally-') && k !== CACHE) await caches.delete(k); await clients.claim(); })()));
addEventListener('message', e => { if (e.data === 'use') void skipWaiting(); });
addEventListener('fetch', e => {
  const u = new URL(e.request.url), base = new URL('./', location.href); if (e.request.method !== 'GET' || u.origin !== base.origin || !u.pathname.startsWith(base.pathname)) return;
  const path = './' + u.pathname.slice(base.pathname.length).replace(/^index\.html$/, ''); if (!(path in FILES)) return;
  e.respondWith((async () => await (await caches.open(CACHE)).match(path) ?? fetch(e.request))());
});
