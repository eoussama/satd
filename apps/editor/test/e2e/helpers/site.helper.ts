import type { Buffer } from "node:buffer";
import type { Server } from "node:http";
import type { AddressInfo } from "node:net";

import { cp, readFile, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { extname, join, resolve } from "node:path";

import { writeServiceWorker } from "../../../config/service-worker.ts";
import { WORKER_FILE } from "../../../src/core/consts/worker.const.ts";



/*
 * A site of its own for a test of the service worker: a copy of the build the end-to-end tests make, served the way
 * a static host serves it, on an address no other test has. What a worker keeps is kept by address, so a test that has
 * its own shares nothing with the others, and can publish over its copy without any of them seeing it.
 */

/**
 * @description
 * The build the end-to-end tests make, which a site is a copy of
 */
const BUILD = resolve(import.meta.dirname, "..", "dist");

/**
 * @description
 * What a browser is told each kind of file is
 */
const TYPES: Readonly<Record<string, string>> = {
  ".css": "text/css; charset=utf-8",
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".txt": "text/plain; charset=utf-8",
  ".webmanifest": "application/manifest+json",
  ".woff2": "font/woff2",
};

/**
 * @description
 * A copy of the built editor, served on an address of its own
 */
export interface ISite {

  /**
   * @description
   * The address the editor is served at
   */
  readonly url: string;

  /**
   * @description
   * Publish a new version over the one that is served: the same build with its page changed by one note,
   * and the worker written anew for it, as the build writes it
   *
   * @param note - What tells the new version from the one before, which its page holds in a comment
   * @returns A promise that settles once the new version is served
   */
  readonly publish: (note: string) => Promise<void>;

  /**
   * @description
   * Serve a worker that is no script at all in place of the one that is served, as a deploy that went wrong would
   *
   * @returns A promise that settles once the broken worker is served
   */
  readonly breakWorker: () => Promise<void>;

  /**
   * @description
   * Stop serving the site, as when its server cannot be reached
   *
   * @returns A promise that settles once nothing answers at the address
   */
  readonly close: () => Promise<void>;
}

/**
 * @description
 * Serve a folder the way a static host does: a file for its path, the page for the folder itself, and nothing else.
 *
 * - Every answer says it may be kept for ten minutes, as GitHub Pages says, so a worker that took a file
 *   from what the browser kept of it rather than from the server would be caught keeping an old one.
 * - What was served once at an address goes on being served there after a new version is published, as the caches
 *   of a host do for a while, so a worker that asked for the page by its plain address would be caught too.
 *   The worker itself is always served as it is now: the browser finds a new version by nothing else.
 *
 * @param folder - The folder to serve
 * @returns A promise that settles with the server once it listens, on a port the system picked
 */
async function serve(folder: string): Promise<Server> {
  const served = new Map<string, Buffer>();

  const server = createServer((request, response) => {
    const url = request.url ?? "/";
    const { pathname } = new URL(url, "http://localhost");
    const file = join(folder, pathname.endsWith("/") ? `${pathname}index.html` : pathname);

    /**
     * @description
     * Answer with what a file holds
     *
     * @param body - What the file holds
     */
    const answer = (body: Buffer): void => {
      if (pathname !== `/${WORKER_FILE}`) {
        served.set(url, body);
      }

      response.writeHead(200, { "Content-Type": TYPES[extname(file)] ?? "application/octet-stream", "Cache-Control": "max-age=600" }).end(body);
    };

    const kept = served.get(url);

    if (kept !== undefined) {
      answer(kept);

      return;
    }

    void readFile(file).then(answer, () => response.writeHead(404).end());
  });

  return new Promise(listening => server.listen(0, "localhost", () => listening(server)));
}

/**
 * @description
 * Copy the built editor into a folder, and serve the copy on an address of its own
 *
 * @param folder - The folder to copy the build into, which a test has for itself
 * @returns A promise that settles with the site once it is served
 */
export async function serveSite(folder: string): Promise<ISite> {
  await cp(BUILD, folder, { recursive: true });

  const server = await serve(folder);
  const { port } = server.address() as AddressInfo;

  return {
    url: `http://localhost:${port}/`,
    publish: async (note) => {
      const page = join(folder, "index.html");

      await writeFile(page, (await readFile(page, "utf8")).replace("</body>", `<!-- ${note} --></body>`));
      await writeServiceWorker(folder);
    },
    breakWorker: async () => writeFile(join(folder, WORKER_FILE), "this is not a script {"),
    close: async () => new Promise((closed) => {
      server.closeAllConnections();
      server.close(() => closed());
    }),
  };
}
