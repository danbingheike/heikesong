const CACHE_NAME = 'carbon-app-cache-v1';
const urlsToCache = [
    '/',
    '/index.html',
    '/style.css',
    '/script.js',
    'https://cdn.tailwindcss.com', // Tailwind CSS CDN
    'https://placehold.co/600x400/E0E0E0/333333?text=校園地圖模擬', // 模擬地圖圖片
    '/icons/icon-192x192.png', // 如果您有這些圖示
    '/icons/icon-512x512.png'  // 如果您有這些圖示
];

// 安裝 Service Worker 並快取所有資源
self.addEventListener('install', event => {
    event.waitUntil(
        caches.open(CACHE_NAME)
            .then(cache => {
                console.log('Opened cache');
                return cache.addAll(urlsToCache);
            })
            .catch(error => {
                console.error('Failed to cache:', error);
            })
    );
});

// 攔截網路請求，優先從快取中返回資源
self.addEventListener('fetch', event => {
    event.respondWith(
        caches.match(event.request)
            .then(response => {
                // 如果快取中有資源，則直接返回
                if (response) {
                    return response;
                }
                // 否則，從網路獲取資源
                return fetch(event.request).catch(() => {
                    // 如果網路也失敗，可以返回一個離線頁面
                    // 例如：return caches.match('/offline.html');
                    console.log('Network request failed and no cache match for:', event.request.url);
                    return new Response('<h1>離線模式，無法載入此內容</h1>', {
                        headers: { 'Content-Type': 'text/html' }
                    });
                });
            })
    );
});

// 啟用 Service Worker，清理舊的快取
self.addEventListener('activate', event => {
    const cacheWhitelist = [CACHE_NAME];
    event.waitUntil(
        caches.keys().then(cacheNames => {
            return Promise.all(
                cacheNames.map(cacheName => {
                    if (cacheWhitelist.indexOf(cacheName) === -1) {
                        return caches.delete(cacheName); // 刪除舊的快取
                    }
                })
            );
        })
    );
});
