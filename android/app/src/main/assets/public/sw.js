/**
 * Copyright 2018 Google Inc. All Rights Reserved.
 * Licensed under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License.
 * You may obtain a copy of the License at
 *     http://www.apache.org/licenses/LICENSE-2.0
 * Unless required by applicable law or agreed to in writing, software
 * distributed under the License is distributed on an "AS IS" BASIS,
 * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
 * See the License for the specific language governing permissions and
 * limitations under the License.
 */

// If the loader is already loaded, just stop.
if (!self.define) {
  let registry = {};

  // Used for `eval` and `importScripts` where we can't get script URL by other means.
  // In both cases, it's safe to use a global var because those functions are synchronous.
  let nextDefineUri;

  const singleRequire = (uri, parentUri) => {
    uri = new URL(uri + ".js", parentUri).href;
    return registry[uri] || (
      
        new Promise(resolve => {
          if ("document" in self) {
            const script = document.createElement("script");
            script.src = uri;
            script.onload = resolve;
            document.head.appendChild(script);
          } else {
            nextDefineUri = uri;
            importScripts(uri);
            resolve();
          }
        })
      
      .then(() => {
        let promise = registry[uri];
        if (!promise) {
          throw new Error(`Module ${uri} didn’t register its module`);
        }
        return promise;
      })
    );
  };

  self.define = (depsNames, factory) => {
    const uri = nextDefineUri || ("document" in self ? document.currentScript.src : "") || location.href;
    if (registry[uri]) {
      // Module is already loading or loaded.
      return;
    }
    let exports = {};
    const require = depUri => singleRequire(depUri, uri);
    const specialDeps = {
      module: { uri },
      exports,
      require
    };
    registry[uri] = Promise.all(depsNames.map(
      depName => specialDeps[depName] || require(depName)
    )).then(deps => {
      factory(...deps);
      return exports;
    });
  };
}
define(['./workbox-cca9a3a2'], (function (workbox) { 'use strict';

  importScripts("/sw-notifications.js");
  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "sw-notifications.js",
    "revision": "ccf87de93d49384fa70fea41a1e7650f"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "981d7524b4aeb47def9ef86754544721"
  }, {
    "url": "pwa-512x512.png",
    "revision": "b7c0f02941c51e6e8a0c96df6f47ce7c"
  }, {
    "url": "pwa-192x192.png",
    "revision": "598afaad2a9c0f5b0c6bd280e1968260"
  }, {
    "url": "index.html",
    "revision": "9e4939f0934545fd0509e15ef199d925"
  }, {
    "url": "icon.svg",
    "revision": "4cb60646ece6d5d2b4a1c1116bd0c748"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "cadf64c2030b386edd54ad670205752b"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/web-CnAbPHeQ.js",
    "revision": null
  }, {
    "url": "assets/web-B4VlEL33.js",
    "revision": null
  }, {
    "url": "assets/index-D819AId-.js",
    "revision": null
  }, {
    "url": "assets/index-Cv3mo4Du.css",
    "revision": null
  }, {
    "url": "assets/aistudio/index_b284f89d.html",
    "revision": null
  }, {
    "url": "assets/aistudio/image_fac8e6b5.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_e02dddbe.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_c2313d4b.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_b583e401.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_8ca902f7.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_8bd62847.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_740d8d29.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_11cf6bf9.png",
    "revision": null
  }, {
    "url": "assets/aistudio/image_0004a3f1.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-11-13_040423_1b445f57.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-11-12_022333_5a126c92.png",
    "revision": null
  }, {
    "url": "assets/aistudio/Screenshot_2026-11-12_022317_484327ae.png",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "cadf64c2030b386edd54ad670205752b"
  }, {
    "url": "icon.svg",
    "revision": "4cb60646ece6d5d2b4a1c1116bd0c748"
  }, {
    "url": "pwa-192x192.png",
    "revision": "598afaad2a9c0f5b0c6bd280e1968260"
  }, {
    "url": "pwa-512x512.png",
    "revision": "b7c0f02941c51e6e8a0c96df6f47ce7c"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "981d7524b4aeb47def9ef86754544721"
  }, {
    "url": "sw-notifications.js",
    "revision": "ccf87de93d49384fa70fea41a1e7650f"
  }, {
    "url": "manifest.json",
    "revision": "235e40541a0bb0a085ff056b9314c901"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
  workbox.registerRoute(/\/audio\/.*\.(mp3|m4a|wav|ogg)$/i, new workbox.CacheFirst({
    "cacheName": "almawaqeet-offline-audio-v1",
    plugins: [new workbox.RangeRequestsPlugin(), new workbox.ExpirationPlugin({
      maxEntries: 350,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200, 206]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/(everyayah\.com|cdn\.islamic\.network|archive\.org|dn\d+\.ca\.archive\.org|www\.hisnmuslim\.com|ar\.assabile\.com|media\.assabile\.com|server\d+\.mp3quran\.net|www\.islamcan\.com)\/.*/i, new workbox.CacheFirst({
    "cacheName": "almawaqeet-offline-audio-v1",
    plugins: [new workbox.RangeRequestsPlugin(), new workbox.ExpirationPlugin({
      maxEntries: 200,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200, 206]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.googleapis\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "google-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');
  workbox.registerRoute(/^https:\/\/fonts\.gstatic\.com\/.*/i, new workbox.CacheFirst({
    "cacheName": "gstatic-fonts-cache",
    plugins: [new workbox.ExpirationPlugin({
      maxEntries: 10,
      maxAgeSeconds: 31536000
    }), new workbox.CacheableResponsePlugin({
      statuses: [0, 200]
    })]
  }), 'GET');

}));
