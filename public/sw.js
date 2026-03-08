// Service Worker for College Event Management System PWA
// Handles offline functionality, caching, and background sync

const CACHE_NAME = 'event-hub-v1';
const STATIC_CACHE_NAME = 'event-hub-static-v1';
const DYNAMIC_CACHE_NAME = 'event-hub-dynamic-v1';

const STATIC_ASSETS = [
    '/',
    '/index.html',
    '/manifest.json',
    '/styles/mobile-responsive.css',
    '/auth/advanced-auth-service.js',
    '/auth/auth-service.js',
    '/auth/auth-ui.js',
    '/services/user-registration-service.js',
    '/services/advanced-event-service.js',
    '/services/advanced-notification-service.js',
    '/services/analytics-service.js',
    '/services/attendance-service.js',
    '/services/realtime-service.js',
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/css/bootstrap.min.css',
    'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
    'https://fonts.googleapis.com/css2?family=Poppins:wght@300;400;500;600;700&display=swap',
    'https://cdn.jsdelivr.net/npm/chart.js',
    'https://unpkg.com/aos@2.3.1/dist/aos.css',
    'https://unpkg.com/aos@2.3.1/dist/aos.js',
    'https://cdn.jsdelivr.net/npm/bootstrap@5.3.0/dist/js/bootstrap.bundle.min.js'
];

// Install event - cache static assets
self.addEventListener('install', (event) => {
    console.log('Service Worker: Installing...');
    
    event.waitUntil(
        caches.open(STATIC_CACHE_NAME)
            .then((cache) => {
                console.log('Service Worker: Caching static assets');
                return cache.addAll(STATIC_ASSETS);
            })
            .then(() => {
                console.log('Service Worker: Static assets cached successfully');
                return self.skipWaiting();
            })
            .catch((error) => {
                console.error('Service Worker: Error caching static assets:', error);
            })
    );
});

// Activate event - clean up old caches
self.addEventListener('activate', (event) => {
    console.log('Service Worker: Activating...');
    
    event.waitUntil(
        caches.keys()
            .then((cacheNames) => {
                return Promise.all(
                    cacheNames.map((cacheName) => {
                        if (cacheName !== STATIC_CACHE_NAME && 
                            cacheName !== DYNAMIC_CACHE_NAME && 
                            cacheName !== CACHE_NAME) {
                            console.log('Service Worker: Deleting old cache:', cacheName);
                            return caches.delete(cacheName);
                        }
                    })
                );
            })
            .then(() => {
                console.log('Service Worker: Activation complete');
                return self.clients.claim();
            })
            .catch((error) => {
                console.error('Service Worker: Error during activation:', error);
            })
    );
});

// Fetch event - network first, then cache
self.addEventListener('fetch', (event) => {
    const { request } = event;
    const url = new URL(request.url);
    
    // Skip non-GET requests
    if (request.method !== 'GET') {
        return;
    }
    
    // Handle different types of requests
    if (isStaticAsset(url)) {
        // Static assets - cache first
        event.respondWith(
            cacheFirst(request)
        );
    } else if (isAPIRequest(url)) {
        // API requests - network first, then cache
        event.respondWith(
            networkFirst(request)
        );
    } else {
        // Other requests - network first, then cache
        event.respondWith(
            networkFirst(request)
        );
    }
});

// Cache first strategy for static assets
async function cacheFirst(request) {
    try {
        const cachedResponse = await caches.match(request);
        
        if (cachedResponse) {
            return cachedResponse;
        }
        
        // Try network
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            const cache = await caches.open(STATIC_CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
        
    } catch (error) {
        console.error('Cache first strategy error:', error);
        return new Response('Offline - No cached version available', {
            status: 503,
            statusText: 'Service Unavailable'
        });
    }
}

// Network first strategy for dynamic content
async function networkFirst(request) {
    try {
        const networkResponse = await fetch(request);
        
        if (networkResponse.ok) {
            // Cache successful responses
            const cache = await caches.open(DYNAMIC_CACHE_NAME);
            cache.put(request, networkResponse.clone());
        }
        
        return networkResponse;
        
    } catch (error) {
        console.error('Network first strategy error:', error);
        
        // Try cache as fallback
        const cachedResponse = await caches.match(request);
        
        if (cachedResponse) {
            return cachedResponse;
        }
        
        // Return offline page for navigation requests
        if (request.destination === 'document') {
            return caches.match('/index.html');
        }
        
        return new Response('Offline - No network connection', {
            status: 503,
            statusText: 'Service Unavailable'
        });
    }
}

// Stale while revalidate strategy
async function staleWhileRevalidate(request) {
    try {
        const cachedResponse = await caches.match(request);
        const networkResponse = fetch(request);
        
        if (cachedResponse) {
            // Return cached version immediately
            networkResponse.then((response) => {
                if (response.ok) {
                    const cache = await caches.open(DYNAMIC_CACHE_NAME);
                    cache.put(request, response);
                }
            });
            
            return cachedResponse;
        }
        
        // No cache, wait for network
        const response = await networkResponse;
        
        if (response.ok) {
            const cache = await caches.open(DYNAMIC_CACHE_NAME);
            cache.put(request, response.clone());
        }
        
        return response;
        
    } catch (error) {
        console.error('Stale while revalidate strategy error:', error);
        throw error;
    }
}

// Helper functions
function isStaticAsset(url) {
    return STATIC_ASSETS.some(asset => url.pathname === asset) ||
           url.pathname.includes('/styles/') ||
           url.pathname.includes('/auth/') ||
           url.pathname.includes('/services/') ||
           url.hostname === 'cdn.jsdelivr.net' ||
           url.hostname === 'cdnjs.cloudflare.com' ||
           url.hostname === 'fonts.googleapis.com' ||
           url.hostname === 'unpkg.com';
}

function isAPIRequest(url) {
    return url.pathname.includes('/api/') ||
           url.hostname.includes('firebaseio.com') ||
           url.hostname.includes('firestore.googleapis.com');
}

// Background sync for offline actions
self.addEventListener('sync', (event) => {
    console.log('Service Worker: Background sync triggered:', event.tag);
    
    if (event.tag === 'background-sync-events') {
        event.waitUntil(syncEvents());
    } else if (event.tag === 'background-sync-registrations') {
        event.waitUntil(syncRegistrations());
    }
});

// Sync events that were created offline
async function syncEvents() {
    try {
        const offlineEvents = await getOfflineData('events');
        
        for (const event of offlineEvents) {
            try {
                // Try to sync with server
                const response = await fetch('/api/events', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(event.data)
                });
                
                if (response.ok) {
                    // Remove from offline storage
                    await removeOfflineData('events', event.id);
                    console.log('Event synced successfully:', event.id);
                }
                
            } catch (error) {
                console.error('Error syncing event:', error);
            }
        }
        
    } catch (error) {
        console.error('Error in syncEvents:', error);
    }
}

// Sync registrations that were created offline
async function syncRegistrations() {
    try {
        const offlineRegistrations = await getOfflineData('registrations');
        
        for (const registration of offlineRegistrations) {
            try {
                // Try to sync with server
                const response = await fetch('/api/registrations', {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                    },
                    body: JSON.stringify(registration.data)
                });
                
                if (response.ok) {
                    // Remove from offline storage
                    await removeOfflineData('registrations', registration.id);
                    console.log('Registration synced successfully:', registration.id);
                }
                
            } catch (error) {
                console.error('Error syncing registration:', error);
            }
        }
        
    } catch (error) {
        console.error('Error in syncRegistrations:', error);
    }
}

// Push notification handling
self.addEventListener('push', (event) => {
    console.log('Service Worker: Push notification received');
    
    const options = {
        body: event.data ? event.data.text() : 'New notification',
        icon: '/icons/icon-192x192.png',
        badge: '/icons/badge-72x72.png',
        vibrate: [100, 50, 100],
        data: {
            dateOfArrival: Date.now(),
            primaryKey: 1
        },
        actions: [
            {
                action: 'explore',
                title: 'Explore',
                icon: '/icons/checkmark.png'
            },
            {
                action: 'close',
                title: 'Close',
                icon: '/icons/xmark.png'
            }
        ]
    };
    
    event.waitUntil(
        self.registration.showNotification('EventHub', options)
    );
});

// Notification click handling
self.addEventListener('notificationclick', (event) => {
    console.log('Service Worker: Notification clicked');
    
    event.notification.close();
    
    if (event.action === 'explore') {
        event.waitUntil(
            clients.openWindow('/')
        );
    } else if (event.action === 'close') {
        // Just close the notification
    } else {
        // Default action - open the app
        event.waitUntil(
            clients.matchAll().then((clientList) => {
                for (const client of clientList) {
                    if (client.url === '/' && 'focus' in client) {
                        return client.focus();
                    }
                }
                if (clients.openWindow) {
                    return clients.openWindow('/');
                }
            })
        );
    }
});

// Periodic background sync (if supported)
if ('periodicSync' in self.registration) {
    self.addEventListener('periodicsync', (event) => {
        console.log('Service Worker: Periodic sync triggered:', event.tag);
        
        if (event.tag === 'periodic-sync-events') {
            event.waitUntil(syncEvents());
        } else if (event.tag === 'periodic-sync-notifications') {
            event.waitUntil(syncNotifications());
        }
    });
}

// Sync notifications
async function syncNotifications() {
    try {
        // Check for new events and send notifications
        const response = await fetch('/api/events/new');
        
        if (response.ok) {
            const newEvents = await response.json();
            
            for (const event of newEvents) {
                await self.registration.showNotification('New Event', {
                    body: event.title,
                    icon: '/icons/icon-192x192.png',
                    data: { eventId: event.id }
                });
            }
        }
        
    } catch (error) {
        console.error('Error in syncNotifications:', error);
    }
}

// IndexedDB helpers for offline storage
async function getOfflineData(storeName) {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('EventHubOfflineDB', 1);
        
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result;
            const transaction = db.transaction([storeName], 'readonly');
            const store = transaction.objectStore(storeName);
            const getRequest = store.getAll();
            
            getRequest.onsuccess = () => resolve(getRequest.result);
            getRequest.onerror = () => reject(getRequest.error);
        };
        
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(storeName)) {
                db.createObjectStore(storeName, { keyPath: 'id' });
            }
        };
    });
}

async function removeOfflineData(storeName, id) {
    return new Promise((resolve, reject) => {
        const request = indexedDB.open('EventHubOfflineDB', 1);
        
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
            const db = request.result;
            const transaction = db.transaction([storeName], 'readwrite');
            const store = transaction.objectStore(storeName);
            const deleteRequest = store.delete(id);
            
            deleteRequest.onsuccess = () => resolve();
            deleteRequest.onerror = () => reject(deleteRequest.error);
        };
        
        request.onupgradeneeded = () => {
            const db = request.result;
            if (!db.objectStoreNames.contains(storeName)) {
                db.createObjectStore(storeName, { keyPath: 'id' });
            }
        };
    });
}

// Message handling from main thread
self.addEventListener('message', (event) => {
    console.log('Service Worker: Message received:', event.data);
    
    if (event.data && event.data.type === 'SKIP_WAITING') {
        self.skipWaiting();
    } else if (event.data && event.data.type === 'CACHE_UPDATE') {
        updateCache();
    }
});

// Update cache
async function updateCache() {
    try {
        const cache = await caches.open(STATIC_CACHE_NAME);
        await cache.addAll(STATIC_ASSETS);
        console.log('Service Worker: Cache updated successfully');
    } catch (error) {
        console.error('Service Worker: Error updating cache:', error);
    }
}

// Cleanup old caches
async function cleanupCaches() {
    try {
        const cacheNames = await caches.keys();
        const deletions = cacheNames
            .filter(name => name !== STATIC_CACHE_NAME && name !== DYNAMIC_CACHE_NAME)
            .map(name => caches.delete(name));
        
        await Promise.all(deletions);
        console.log('Service Worker: Old caches cleaned up');
    } catch (error) {
        console.error('Service Worker: Error cleaning up caches:', error);
    }
}

// Performance monitoring
self.addEventListener('fetch', (event) => {
    const startTime = performance.now();
    
    event.waitUntil(
        fetch(event.request).then(response => {
            const endTime = performance.now();
            const duration = endTime - startTime;
            
            // Log performance metrics
            if (duration > 1000) { // Log slow requests
                console.log(`Slow request detected: ${event.request.url} took ${duration}ms`);
            }
            
            return response;
        }).catch(error => {
            const endTime = performance.now();
            const duration = endTime - startTime;
            
            console.error(`Request failed: ${event.request.url} after ${duration}ms`, error);
            throw error;
        })
    );
});

console.log('Service Worker: Loaded successfully');
