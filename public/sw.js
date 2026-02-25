/// <reference lib="webworker" />

const CACHE_NAME = 'autocorp-v1';
const STATIC_ASSETS = [
    '/',
    '/agents',
    '/missions',
    '/memory',
    '/marketplace',
    '/governance',
    '/settings',
    '/mobile',
    '/login',
];

// Install event - cache static assets
self.addEventListener('install', (event: ExtendableEvent) => {
    event.waitUntil(
        caches.open(CACHE_NAME).then((cache) => {
            console.log('[SW] Caching static assets');
            return cache.addAll(STATIC_ASSETS);
        })
    );
    // Activate immediately
    (self as unknown as ServiceWorkerGlobalScope).skipWaiting();
});

// Activate event - clean old caches
self.addEventListener('activate', (event: ExtendableEvent) => {
    event.waitUntil(
        caches.keys().then((cacheNames) => {
            return Promise.all(
                cacheNames
                    .filter((name) => name !== CACHE_NAME)
                    .map((name) => caches.delete(name))
            );
        })
    );
    // Take control of all clients
    (self as unknown as ServiceWorkerGlobalScope).clients.claim();
});

// Fetch event - network first, fallback to cache
self.addEventListener('fetch', (event: FetchEvent) => {
    // Skip non-GET requests
    if (event.request.method !== 'GET') return;

    // Skip API calls (always network)
    if (event.request.url.includes('/api/')) return;

    event.respondWith(
        fetch(event.request)
            .then((response) => {
                // Clone and cache successful responses
                if (response.ok) {
                    const responseClone = response.clone();
                    caches.open(CACHE_NAME).then((cache) => {
                        cache.put(event.request, responseClone);
                    });
                }
                return response;
            })
            .catch(() => {
                // Network failed, try cache
                return caches.match(event.request).then((cached) => {
                    if (cached) return cached;
                    // Fallback to offline page for navigations
                    if (event.request.mode === 'navigate') {
                        return caches.match('/');
                    }
                    return new Response('Offline', { status: 503 });
                });
            })
    );
});

// Push notification handler
self.addEventListener('push', (event: PushEvent) => {
    const data = event.data?.json() || {
        title: 'AUTOCORP',
        body: 'New notification',
        icon: '/icon-192.png',
    };

    event.waitUntil(
        (self as unknown as ServiceWorkerGlobalScope).registration.showNotification(data.title, {
            body: data.body,
            icon: data.icon || '/icon-192.png',
            badge: '/icon-192.png',
            vibrate: [100, 50, 100],
            data: data.url,
        })
    );
});

// Notification click handler
self.addEventListener('notificationclick', (event: NotificationEvent) => {
    event.notification.close();

    if (event.notification.data) {
        event.waitUntil(
            (self as unknown as ServiceWorkerGlobalScope).clients.openWindow(event.notification.data)
        );
    }
});

export { };
