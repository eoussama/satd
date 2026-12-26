import type { Plugin } from "vite";

import { createHash } from "node:crypto";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join, relative, resolve, sep } from "node:path";

import { CACHE_PREFIX, HELD_MESSAGE, SERVE_MESSAGE, TAKE_OVER_MESSAGE, WORKER_FILE } from "../src/core/consts/worker.const.ts";



/**
 * @description
 * The page of a build. The worker keeps it under the address of the folder it is in, which is where the editor opens.
 */
const PAGE_FILE = "index.html";

/**
 * @description
 * The files of a build the editor never asks for, which the worker does not keep: itself, what tells search engines what to read,
 * and the picture a link to the editor is shown with elsewhere
 */
const UNKEPT_FILES: ReadonlyArray<string> = [WORKER_FILE, "robots.txt", "social.png"];

/**
 * @description
 * The folder of a build whose files are named after what they hold: another file is never served under the name of one of them
 */
const NAMED_FOLDER = "assets/";

/**
 * @description
 * How many characters of the hash of a build make its version: enough that no two builds share one
 */
const VERSION_LENGTH = 12;

/**
 * @description
 * Write the source of the service worker of a build: the script that keeps every file of the build in the browser,
 * so that the editor opens at once and works with no network.
 *
 * - As it is installed it keeps every file, in a cache named after the version, and then waits.
 *   It never takes the place of a worker that serves a window by itself.
 * - A file whose name can be that of another file in the next build, as the page is, is asked for with the version after its address.
 *   A host may go on answering for an address with the file of the build before for a while, and a page of one build kept with the scripts
 *   of another would not open. A file named after what it holds is taken from the browser when the page has loaded it by then,
 *   or from an earlier build that had the same: nothing is fetched twice.
 * - It takes over when a window asks it to and no other window of the editor is open, or once they are all closed.
 *   Only then do the caches of the other versions go, so that no window loses the files it has yet to load.
 * - A window the browser loaded past the worker, as it does when everything is to be reloaded, is served by it once it asks to be.
 *   The browser holds a new version back only for the windows a worker serves.
 * - It answers a GET for a file of the build with what it kept, whether there is a network or not, the page included.
 *   Every other request is left alone, one for a part of a file among them, and nothing is added to the cache after the worker is installed.
 *   A file the browser lost, or cannot read back, is asked of the server as if there were no worker.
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
const VERSION = ${JSON.stringify(`?${version}`)};
const URLS = ${JSON.stringify(urls)};
const ROOT = new URL("./", self.location.href).href;
const NAMED = ROOT + ${JSON.stringify(NAMED_FOLDER)};
const PAGE = ROOT + ${JSON.stringify(PAGE_FILE)};
const KEPT = new Set(URLS.map(url => new URL(url, ROOT).href));

// The address a file is asked for and kept under. One that can be another file in another build has the version after it.
const toKey = url => url.startsWith(NAMED) ? url : url + VERSION;

// Every file of the build is kept before the worker counts as installed. One that can be another file in another build
// is asked of the server anew: what the browser has of it, or a cache on the way to the server, may be of another build.
// One that is named after what it holds is the same wherever it comes from, and is not fetched again when the browser has it.
// One that is missing fails them all. The worker then waits: it does not take the place of one that serves a window that is open.
self.addEventListener("install", (event) => {
  event.waitUntil(caches.open(CACHE).then(cache => cache.addAll([...KEPT].map(url => new Request(toKey(url), { cache: url.startsWith(NAMED) ? "default" : "reload" })))));
});

// A window that no worker serves asks to be served by this one, which is there already.
self.addEventListener("message", (event) => {
  if (event.data === ${JSON.stringify(SERVE_MESSAGE)}) {
    event.waitUntil(self.clients.claim());
  }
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
// Anything else is left alone: another method, another address, a file the build does not have, a part of a file.
// What the browser lost, or cannot read back, is asked of the server.
self.addEventListener("fetch", (event) => {
  const url = new URL(event.request.url);

  url.search = "";
  url.hash = "";

  const kept = url.href === PAGE ? ROOT : url.href;

  if (event.request.method !== "GET" || event.request.headers.has("range") || !KEPT.has(kept)) {
    return;
  }

  event.respondWith(caches.open(CACHE)
    .then(cache => cache.match(toKey(kept), { ignoreVary: true }))
    .catch(() => undefined)
    .then(response => response ?? fetch(event.request)));
});
`;
}

/**
 * @description
 * List the files of a build the worker keeps: every file under its root that the editor can ask for
 *
 * @param root - The folder of the build
 * @returns The files, each relative to the root with forward slashes, in an order that is the same every time
 */
export async function listFiles(root: string): Promise<Array<string>> {
  const entries = await readdir(root, { recursive: true, withFileTypes: true });

  return entries
    .filter(entry => entry.isFile())
    .map(entry => relative(root, join(entry.parentPath, entry.name)).split(sep).join("/"))
    .filter(file => !UNKEPT_FILES.includes(file))
    .sort();
}

/**
 * @description
 * Make the version of a build from its files: what each is called and what it holds.
 * Two builds of the same files have the same version, and a build with one byte changed has another.
 *
 * @param root - The folder of the build
 * @param files - The files of the build, each relative to the root
 * @returns The version
 */
export async function hashFiles(root: string, files: ReadonlyArray<string>): Promise<string> {
  const hash = createHash("sha256");

  for (const file of files) {
    hash.update(file).update(await readFile(join(root, file)));
  }

  return hash.digest("hex").slice(0, VERSION_LENGTH);
}

/**
 * @description
 * Write the service worker of a build at its root, in place of the one that is there, from the files the build holds now
 *
 * @param root - The folder of the build
 * @returns A promise that settles with the version of the build once the worker is written
 */
export async function writeServiceWorker(root: string): Promise<string> {
  const files = await listFiles(root);
  const version = await hashFiles(root, files);

  await writeFile(join(root, WORKER_FILE), createServiceWorker(files, version));

  return version;
}

/**
 * @description
 * A Vite plugin that writes the service worker of the editor into a build, once everything else of the build is written.
 * The development server has none: it serves files that change with every edit.
 * A build that failed is left as it is: it may have no files to list, and what is told then has to be what failed.
 *
 * @returns The plugin
 */
export function serviceWorker(): Plugin {
  let root = "dist";

  return {
    name: "satd:service-worker",
    apply: "build",
    configResolved(config) {
      root = resolve(config.root, config.build.outDir);
    },
    async closeBundle(error?: Error) {
      if (error === undefined) {
        await writeServiceWorker(root);
      }
    },
  };
}
