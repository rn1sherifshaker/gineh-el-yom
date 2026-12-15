// جنيه × اليوم - offline shell for the installed app.
const VERSION = 'gineh-ca3dec5a56';
const SHELL = ['./', './index.html', './manifest.webmanifest', './icon-192.png', './icon-512.png', './icon-maskable-512.png', './apple-touch-icon.png'];
const AYAH = 'https://everyayah.com/data/Husary_64kbps/002261.mp3';

self.addEventListener('install', (event) => {
    event.waitUntil((async () => {
        const cache = await caches.open(VERSION);
        await cache.addAll(SHELL);
        // The splash recitation is the only thing that lives off-origin; keep a copy so
        // the app still opens and speaks with no network. It never fails the install.
        try {
            const response = await fetch(AYAH, { mode: 'cors' });
            if (response.ok) await cache.put(AYAH, response);
        } catch (error) {
            // Offline at install time: the app falls back to the network for this.
        }
        await self.skipWaiting();
    })());
});

self.addEventListener('activate', (event) => {
    event.waitUntil((async () => {
        const keys = await caches.keys();
        await Promise.all(keys.filter((key) => key !== VERSION && key.startsWith('gineh-')).map((key) => caches.delete(key)));
        await self.clients.claim();
    })());
});

self.addEventListener('fetch', (event) => {
    const request = event.request;
    if (request.method !== 'GET') return;
    const url = new URL(request.url);

    if (request.mode === 'navigate') {
        event.respondWith((async () => {
            try {
                return await fetch(request);
            } catch (error) {
                const shell = await caches.match('./index.html', { cacheName: VERSION });
                return shell || (await caches.match('./')) || Response.error();
            }
        })());
        return;
    }

    if (url.origin === self.location.origin || url.href === AYAH) {
        event.respondWith((async () => {
            const cache = await caches.open(VERSION);
            const cached = await cache.match(request, { ignoreSearch: true });
            if (cached) return cached;
            try {
                const response = await fetch(request);
                if (response.ok && url.href === AYAH) cache.put(AYAH, response.clone());
                return response;
            } catch (error) {
                return Response.error();
            }
        })());
    }
});
