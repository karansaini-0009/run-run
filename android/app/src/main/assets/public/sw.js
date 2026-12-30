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
    "url": "registerSW.js",
    "revision": "1872c500de691dce40960bb85481de07"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "617a1b7399a84e2681cd344dc9cb1858"
  }, {
    "url": "pwa-512x512.png",
    "revision": "958405647b7c9e1e06d5969ee2b08dc6"
  }, {
    "url": "pwa-192x192.png",
    "revision": "f4ee65ee50328294fcbe7936cfba4fad"
  }, {
    "url": "index.html",
    "revision": "ac275883959c26a467ba711b3152d2b9"
  }, {
    "url": "icon.svg",
    "revision": "accfafdffd75860b6fe55f7676c88943"
  }, {
    "url": "apple-touch-icon.png",
    "revision": "0977d2a96cedc205ca9347b98ab00504"
  }, {
    "url": "src/assets/images/world_sapphire_rapids_1798394102735.jpg",
    "revision": "54ce16304b0e4c9416bdff6b819ca01b"
  }, {
    "url": "src/assets/images/world_moonlit_sanctum_1798394104372.jpg",
    "revision": "1f23c1be9137fbb8f0d45bfc494f5328"
  }, {
    "url": "src/assets/images/world_forgotten_kingdom_1798394105089.jpg",
    "revision": "0b88a2d0b5143c17e4a11c25891d4dbb"
  }, {
    "url": "src/assets/images/world_emerald_jungle_1798394102230.jpg",
    "revision": "95e6036e1e4410877ab9b0cf3112da56"
  }, {
    "url": "src/assets/images/world_crimson_canyon_1798394101939.jpg",
    "revision": "11ccdee9ed69350b496bbda85b30af4b"
  }, {
    "url": "src/assets/images/jungle_wood_planks_1798561161789.jpg",
    "revision": "5faac835f8b04cf25ae4aec47e060a79"
  }, {
    "url": "src/assets/images/jungle_stone_tile_1798561145593.jpg",
    "revision": "c546ee75207be39ae7dea63f92463e8e"
  }, {
    "url": "src/assets/images/jungle_cliff_moss_1798561147159.jpg",
    "revision": "b755abf93a3245afa094afb9f8456080"
  }, {
    "url": "assets/world_sapphire_rapids_1798394102735-BKGtVtlN.jpg",
    "revision": null
  }, {
    "url": "assets/world_moonlit_sanctum_1798394104372-B-T3oMKn.jpg",
    "revision": null
  }, {
    "url": "assets/world_forgotten_kingdom_1798394105089-Bz94yDhA.jpg",
    "revision": null
  }, {
    "url": "assets/world_emerald_jungle_1798394102230-BKcl8mbR.jpg",
    "revision": null
  }, {
    "url": "assets/world_crimson_canyon_1798394101939-CKCKU2Rw.jpg",
    "revision": null
  }, {
    "url": "assets/jungle_wood_planks_1798561161789-DeUwu5rM.jpg",
    "revision": null
  }, {
    "url": "assets/jungle_stone_tile_1798561145593-xWaTj5Th.jpg",
    "revision": null
  }, {
    "url": "assets/jungle_cliff_moss_1798561147159-DERGg2ro.jpg",
    "revision": null
  }, {
    "url": "assets/index-CahLROrT.css",
    "revision": null
  }, {
    "url": "assets/index-C6emOoOg.js",
    "revision": null
  }, {
    "url": "assets/models/temple_arch.glb",
    "revision": null
  }, {
    "url": "assets/models/stone_barrier.glb",
    "revision": null
  }, {
    "url": "assets/models/palm_tree.glb",
    "revision": null
  }, {
    "url": "assets/models/jungle_rock.glb",
    "revision": null
  }, {
    "url": "assets/models/jungle_fern.glb",
    "revision": null
  }, {
    "url": "assets/models/jungle_bird.glb",
    "revision": null
  }, {
    "url": "assets/models/guardian_panther.glb",
    "revision": null
  }, {
    "url": "assets/models/explorer.glb",
    "revision": null
  }, {
    "url": "assets/models/banyan_tree.glb",
    "revision": null
  }, {
    "url": "apple-touch-icon.png",
    "revision": "0977d2a96cedc205ca9347b98ab00504"
  }, {
    "url": "icon.svg",
    "revision": "accfafdffd75860b6fe55f7676c88943"
  }, {
    "url": "pwa-192x192.png",
    "revision": "f4ee65ee50328294fcbe7936cfba4fad"
  }, {
    "url": "pwa-512x512.png",
    "revision": "958405647b7c9e1e06d5969ee2b08dc6"
  }, {
    "url": "pwa-maskable-512x512.png",
    "revision": "617a1b7399a84e2681cd344dc9cb1858"
  }, {
    "url": "manifest.webmanifest",
    "revision": "045db8770bf2ec595d6bd76d638d0d0c"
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
