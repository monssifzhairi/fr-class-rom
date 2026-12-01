/**
 * MONSSIF CLASSROOM — Service Worker
 * Application shell caching only.
 *
 * SECURITY: Never cache private student submissions, auth responses,
 * or sensitive Supabase content. Only static assets and app shell.
 *
 * Strategy:
 * - HTML shell routes: network-first (always serve fresh HTML referencing
 *   the current JS/CSS asset hashes), cache as fallback only when offline.
 * - Static assets (JS, CSS, images): network-first with cache fallback.
 * - Supabase/auth/storage: never cached.
 */

const CACHE_NAME = 'monssif-classroom-v2';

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

// Fetch handler
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);

  // Never cache Supabase requests (auth, storage, database)
  if (
    url.hostname.includes('supabase.co') ||
    url.hostname.includes('supabase.com')
  ) {
    return;
  }

  // Never cache API/Edge Function calls
  if (
    url.pathname.includes('/functions/v1/') ||
    url.pathname.includes('/rest/v1/')
  ) {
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

  // HTML shell routes: network-first, cache as offline fallback
  if (SHELL_URLs.includes(url.pathname) || url.pathname === '/') {
    event.respondWith(
      fetch(request)
        .then((response) => {
          if (response.ok) {
            const clone = response.clone();
            caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
          }
          return response;
        })
        .catch(() => {
          // Offline fallback: serve cached shell if available
          return caches.match(request).then((cached) => {
            if (cached) return cached;
            // No cached shell available — return a minimal response
            // so the browser doesn't hang; the app will show its own error UI.
            return new Response(
              '<!doctype html><html><head><meta charset="utf-8"><title>MONSSIF CLASSROOM</title></head><body><div id="root"></div></body></html>',
              { headers: { 'Content-Type': 'text/html' } },
            );
          });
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
