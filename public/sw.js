/**
 * MONSSIF CLASSROOM — Service Worker
 * Application shell caching only.
 *
 * SECURITY: Never cache private student submissions, auth responses,
 * or sensitive Supabase content. Only static assets and app shell.
 */

const CACHE_NAME = 'monssif-classroom-v1';
const SHELL_URLs = [
  '/',
  '/login',
  '/dashboard',
  '/assignments',
  '/submissions',
  '/users',
  '/classes',
  '/audit',
  '/settings',
  '/change-password',
  '/favicon.svg',
  '/manifest.webmanifest',
];

// Cache static assets on install (non-fatal if some URLs fail)
self.addEventListener('install', (event) => {
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      return Promise.allSettled(
        SHELL_URLs.map((url) =>
          fetch(url).then((response) => {
            if (response.ok) {
              return cache.put(url, response);
            }
            return null;
          }),
        ),
      );
    }),
  );
  self.skipWaiting();
});

// Activate and clean old caches
self.addEventListener('activate', (event) => {
  event.waitUntil(
    caches.keys().then((keys) => {
      return Promise.all(
        keys.filter((key) => key !== CACHE_NAME).map((key) => caches.delete(key)),
      );
    }),
  );
  self.clients.claim();
});

// Fetch: cache-first for shell, network-first for everything else
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never cache Supabase requests (auth, storage, database)
  if (url.hostname.includes('supabase.co') || url.hostname.includes('supabase.com')) {
    return;
  }

  // Never cache API/Edge Function calls
  if (url.pathname.includes('/functions/v1/') || url.pathname.includes('/rest/v1/')) {
    return;
  }

  // Never cache storage (private submissions)
  if (url.pathname.includes('/storage/v1/')) {
    return;
  }

  // Never cache non-GET requests
  if (request.method !== 'GET') {
    return;
  }

  // Cache-first for app shell routes (HTML pages)
  if (SHELL_URLs.includes(url.pathname) || url.pathname === '/') {
    event.respondWith(
      caches.match(request).then((cached) => {
        if (cached) return cached;
        return fetch(request)
          .then((response) => {
            if (response.ok) {
              const clone = response.clone();
              caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
            }
            return response;
          })
          .catch(() => cached);
      }),
    );
    return;
  }

  // For static assets (JS, CSS, images): network-first with cache fallback
  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok && response.type === 'basic') {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => caches.match(request)),
  );
});
