"use strict";

var CACHE_PREFIX = "fib4-calculator-";
var CACHE_VERSION = "v1.2.0";
var CACHE_NAME = CACHE_PREFIX + CACHE_VERSION;

// Chỉ lưu đệm các tệp tĩnh của ứng dụng; tuyệt đối không lưu dữ liệu người bệnh.
var APP_SHELL_ASSETS = [
  "./",
  "./index.html",
  "./styles.css",
  "./app.js",
  "./manifest.json",
  "./icons/icon.svg",
  "./icons/icon-192.png",
  "./icons/icon-512.png",
  "./icons/icon-maskable-192.png",
  "./icons/icon-maskable-512.png",
  "./icons/apple-touch-icon.png",
];

function getAllowedPathSet() {
  var allowed = new Set();
  var scopeUrl = (self.registration && self.registration.scope) || self.location.href;
  for (var i = 0; i < APP_SHELL_ASSETS.length; i += 1) {
    try {
      allowed.add(new URL(APP_SHELL_ASSETS[i], scopeUrl).pathname);
    } catch (e) {
      // Bỏ qua nếu không thể phân tích đường dẫn.
    }
  }
  return allowed;
}

self.addEventListener("install", function (event) {
  event.waitUntil(
    caches
      .open(CACHE_NAME)
      .then(function (cache) {
        var requests = APP_SHELL_ASSETS.map(function (asset) {
          return new Request(asset, { cache: "reload" });
        });
        return cache.addAll(requests);
      })
      .then(function () {
        return self.skipWaiting();
      })
  );
});

self.addEventListener("activate", function (event) {
  event.waitUntil(
    caches
      .keys()
      .then(function (keys) {
        return Promise.all(
          keys
            .filter(function (key) {
              return key.indexOf(CACHE_PREFIX) === 0 && key !== CACHE_NAME;
            })
            .map(function (oldKey) {
              return caches.delete(oldKey);
            })
        );
      })
      .then(function () {
        return self.clients.claim();
      })
  );
});

self.addEventListener("fetch", function (event) {
  var request = event.request;
  if (request.method !== "GET") {
    return;
  }

  var url = new URL(request.url);
  if (url.origin !== self.location.origin) {
    return;
  }

  // Không lưu đệm các yêu cầu có tham số truy vấn.
  if (url.search) {
    return;
  }

  var allowedPaths = getAllowedPathSet();
  var isNavigation = request.mode === "navigate";
  var isShellAsset = allowedPaths.has(url.pathname);

  if (!isNavigation && !isShellAsset) {
    return;
  }

  event.respondWith(
    caches.open(CACHE_NAME).then(function (cache) {
      return cache.match(request).then(function (cachedResponse) {
        if (cachedResponse) {
          return cachedResponse;
        }

        if (isNavigation) {
          return fetch(request).catch(function () {
            return cache.match("./index.html").then(function (fallback) {
              return fallback || cache.match("./");
            });
          });
        }

        return fetch(request).then(function (networkResponse) {
          if (networkResponse && networkResponse.status === 200 && networkResponse.type === "basic") {
            cache.put(request, networkResponse.clone());
          }
          return networkResponse;
        });
      });
    })
  );
});
