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
define(['./workbox-afac4cd2'], (function (workbox) { 'use strict';

  self.skipWaiting();
  workbox.clientsClaim();
  /**
   * The precacheAndRoute() method efficiently caches and responds to
   * requests for URLs in the manifest.
   * See https://goo.gl/S9QRab
   */
  workbox.precacheAndRoute([{
    "url": "pwa-maskable-512x512.png",
    "revision": "5007ce8c4ac286390bd78d65f340a511"
  }, {
    "url": "pwa-512x512.png",
    "revision": "fe4cd70d4fdc3038aeb977fcb0d3527a"
  }, {
    "url": "pwa-192x192.png",
    "revision": "851caf18d70f7513480a3b9c612c3495"
  }, {
    "url": "index.html",
    "revision": "ab2ae2a5a4a0f71c4669af2c8789f9ce"
  }, {
    "url": "icon.svg",
    "revision": "895706b0f88a24845af4ff37fd7f31aa"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "8b85d392133819bdf9fa2817dd3f1173"
  }, {
    "url": "assets/workbox-window.prod.es5-Bd17z0YL.js",
    "revision": null
  }, {
    "url": "assets/web-CVZ7xn1W.js",
    "revision": null
  }, {
    "url": "assets/index-DDLgTX5I.js",
    "revision": null
  }, {
    "url": "assets/index-CVatXQaR.css",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "8b85d392133819bdf9fa2817dd3f1173"
  }, {
    "url": "icon.svg",
    "revision": "895706b0f88a24845af4ff37fd7f31aa"
  }, {
    "url": "pwa-192x192.png",
    "revision": "851caf18d70f7513480a3b9c612c3495"
  }, {
    "url": "pwa-512x512.png",
    "revision": "fe4cd70d4fdc3038aeb977fcb0d3527a"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "5007ce8c4ac286390bd78d65f340a511"
  }, {
    "url": "manifest.webmanifest",
    "revision": "f560598ecfdd3e3b0154ba6068094363"
  }], {});
  workbox.cleanupOutdatedCaches();
  workbox.registerRoute(new workbox.NavigationRoute(workbox.createHandlerBoundToURL("index.html")));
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
