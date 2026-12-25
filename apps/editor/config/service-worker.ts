import { CACHE_PREFIX, HELD_MESSAGE, TAKE_OVER_MESSAGE } from "../src/core/consts/worker.const.ts";



/**
 * @description
 * The page of a build. The worker keeps it under the address of the folder it is in, which is where the editor opens.
 */
const PAGE_FILE = "index.html";

/**
 * @description
 * Write the source of the service worker of a build: the script that keeps every file of the build in the browser,
 * so that the editor opens at once and works with no network.
 *
 * - As it is installed it keeps every file, in a cache named after the version, and then waits.
 *   It never takes the place of a worker that serves a window by itself.
 * - It takes over when a window asks it to and no other window of the editor is open, or once they are all closed.
 *   Only then do the caches of the other versions go, so that no window loses the files it has yet to load.
 * - It answers a GET for a file of the build with what it kept, whether there is a network or not, the page included.
 *   Every other request is left alone, and nothing is added to the cache after the worker is installed.
 *
 * @param files - The files of the build, each relative to its root, with forward slashes
 * @param version - What tells the build from every other, which its cache is named after
 * @returns The source of the worker
 */
export function createServiceWorker(files: ReadonlyArray<string>, version: string): string {
  const urls = files.map(file => `./${file === PAGE_FILE ? "" : file}`);

  return `// Written when the editor is built, from the files of the build. Do not edit.
const PREFIX = ${JSON.stringify(CACHE_PREFIX)};
const CACHE = ${JSON.stringify(`${CACHE_PREFIX}${version}`)};
const URLS = ${JSON.stringify(urls)};
const ROOT = new URL("./", self.location.href).href;
const PAGE = ROOT + ${JSON.stringify(PAGE_FILE)};
const KEPT = new Set(URLS.map(url => new URL(url, ROOT).href));

// Every file of the build is kept before the worker counts as installed. Each is asked of the server anew,
// and not taken from what the browser has of it, which may be of another build. One that is missing fails them all.
// The worker then waits: it does not take the place of one that serves a window that is open.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll(URLS.map(url => new Request(url, { cache: "reload" })))));
});

// A window asks the worker to take over. It does when that window is the only one of the editor that is open:
// any other would be left with a page whose files are gone. Otherwise it says so, and goes on waiting.
self.addEventListener("message", (event) => {
  if (event.data !== ${JSON.stringify(TAKE_OVER_MESSAGE)}) {
    return;
  }

  event.waitUntil(self.clients.matchAll({ type: "window", includeUncontrolled: true }).then((windows) => {
    const alone = windows.every(client => client.id === event.source.id || !client.url.startsWith(ROOT));

    return alone ? self.skipWaiting() : event.source.postMessage(${JSON.stringify(HELD_MESSAGE)});
  }));
});

// Once the worker has taken over, the caches of every other version go, and the windows that are open are its own.
// With a newer worker already on its way in nothing goes: that one clears up when its turn comes.
self.addEventListener("activate", (event) => {
  event.waitUntil((async () => {
    if (!self.registration.installing && !self.registration.waiting) {
      const names = await caches.keys();

      await Promise.all(names.filter(name => name.startsWith(PREFIX) && name !== CACHE).map(name => caches.delete(name)));
    }

    await self.clients.claim();
  })());
});

// A GET for a file of the build is answered with what was kept of it, whether there is a network or not.
// The page is the same page whatever follows its address after a question mark.
// Anything else is left alone: another method, another address, a file the build does not have.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  url.search = "";
  url.hash = "";

  const kept = url.href === PAGE ? ROOT : url.href;

  if (event.request.method !== "GET" || !KEPT.has(kept)) {
    return;
  }

  event.respondWith(caches.open(CACHE)
    .then(cache => cache.match(kept, { ignoreVary: true }))
    .then(response => response ?? fetch(event.request)));
});
`;
}
