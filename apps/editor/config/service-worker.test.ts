import type { TNullable } from "@eoussama/core";

import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { runInNewContext } from "node:vm";

import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { HELD_MESSAGE, SERVE_MESSAGE, TAKE_OVER_MESSAGE, WORKER_FILE } from "../src/core/consts/worker.const.ts";
import { createServiceWorker, hashFiles, listFiles, serviceWorker, writeServiceWorker } from "./service-worker.ts";



/**
 * @description
 * A request, as far as the worker looks at one
 */
interface IRequest {

  /**
   * @description
   * The address that is asked for, in full
   */
  readonly url: string;

  /**
   * @description
   * The method it is asked with
   */
  readonly method: string;

  /**
   * @description
   * What else is said of what is asked for
   */
  readonly headers: Headers;

  /**
   * @description
   * How the browser's own cache is to be used for it
   */
  readonly cache?: string;
}

/**
 * @description
 * An answer to a request, as far as the worker looks at one
 */
interface IResponse {

  /**
   * @description
   * Whether the server had what was asked for
   */
  readonly ok: boolean;

  /**
   * @description
   * What the answer holds
   */
  readonly body: string;
}

/**
 * @description
 * A window the worker knows of
 */
interface IWindow {

  /**
   * @description
   * What tells the window from every other
   */
  readonly id: string;

  /**
   * @description
   * The address of the page the window shows
   */
  readonly url: string;

  /**
   * @description
   * What the worker told the window so far
   */
  readonly messages: Array<unknown>;

  /**
   * @description
   * Tell the window something
   *
   * @param message - What to tell it
   */
  readonly postMessage: (message: unknown) => void;
}

/**
 * @description
 * How the worker dealt with an event
 */
interface IOutcome {

  /**
   * @description
   * Whether the worker answered the event itself, which for a request is to not leave it to the browser
   */
  readonly answered: boolean;

  /**
   * @description
   * What it answered with, or null when it answered nothing
   */
  readonly response: TNullable<IResponse>;
}

/**
 * @description
 * A stand-in for the world a service worker runs in: what it listens through, the caches, the network,
 * the windows and the registration it is part of
 */
interface IWorld {

  /**
   * @description
   * What the server has, by address, whatever follows the address after a question mark.
   * A request for anything else is answered as missing.
   */
  readonly server: Map<string, string>;

  /**
   * @description
   * What a cache on the way to the server has, by address with what follows it after a question mark.
   * It answers for what it has before the server is asked, as the caches of a host do for a while after a new build.
   */
  readonly edge: Map<string, string>;

  /**
   * @description
   * The caches of the address, each by name, with what it holds by address
   */
  readonly caches: Map<string, Map<string, IResponse>>;

  /**
   * @description
   * Every request that reached the network, in order
   */
  readonly asked: Array<IRequest>;

  /**
   * @description
   * The windows that are open
   */
  readonly windows: Array<IWindow>;

  /**
   * @description
   * The workers that come after this one in its registration, each null when there is none
   */
  readonly registration: { installing: TNullable<object>; waiting: TNullable<object> };

  /**
   * @description
   * Whether there is a network and whether the browser can read its caches, which a test changes, and what the worker did
   * so far beside answering: whether it asked to stop waiting, and whether it took the open windows for its own
   */
  readonly state: { online: boolean; readable: boolean; skipped: boolean; claimed: boolean };

  /**
   * @description
   * Tell the worker of an event, and wait for everything it does about it
   *
   * @param type - The kind of event
   * @param init - What the event holds
   * @returns How the worker dealt with it
   */
  readonly dispatch: (type: string, init?: Record<string, unknown>) => Promise<IOutcome>;

  /**
   * @description
   * Ask the worker for an address, as a page does
   *
   * @param url - The address
   * @param method - The method, GET unless given
   * @param headers - What else is said of what is asked for, nothing unless given
   * @returns How the worker dealt with the request
   */
  readonly request: (url: string, method?: string, headers?: Record<string, string>) => Promise<IOutcome>;
}

/**
 * @description
 * Open a window in a world
 *
 * @param world - The world
 * @param id - What tells the window from every other
 * @param url - The address of the page it shows
 * @returns The window
 */
function openWindow(world: IWorld, id: string, url: string): IWindow {
  const messages: Array<unknown> = [];
  const opened: IWindow = { id, url, messages, postMessage: message => void messages.push(message) };

  world.windows.push(opened);

  return opened;
}

/**
 * @description
 * Run the source of a worker in a world made for it, the way a browser runs the worker it fetched.
 * The world has what the worker uses and nothing else, so a worker that reaches for more fails here.
 *
 * @param source - The source of the worker
 * @param location - The address the worker was fetched from
 * @returns The world, with the worker listening in it
 */
function runWorker(source: string, location: string = "https://satd.test/sw.js"): IWorld {
  const listeners = new Map<string, Array<(event: unknown) => void>>();
  const server = new Map<string, string>();
  const edge = new Map<string, string>();
  const stores = new Map<string, Map<string, IResponse>>();
  const asked: Array<IRequest> = [];
  const windows: Array<IWindow> = [];
  const registration = { installing: null, waiting: null };
  const state = { online: true, readable: true, skipped: false, claimed: false };

  /**
   * @description
   * Answer a request the way the network does: with what the nearest that has it has, as missing, or not at all with no network
   *
   * @param request - The request
   * @returns A promise that settles with the answer
   */
  const fetch = async (request: IRequest): Promise<IResponse> => {
    asked.push(request);

    if (!state.online) {
      throw new TypeError("Failed to fetch");
    }

    const body = edge.get(request.url) ?? server.get(request.url.replace(/\?.*$/, ""));

    return body === undefined ? { ok: false, body: "" } : { ok: true, body, clone: () => ({ ok: true, body }) } as IResponse;
  };

  /**
   * @description
   * Open a cache by its name, which makes it when there is none
   *
   * @param name - The name of the cache
   * @returns A promise that settles with what the worker uses of a cache, or rejects when the browser cannot read its caches
   */
  const open = async (name: string): Promise<object> => {
    if (!state.readable) {
      throw new Error("Unexpected internal error.");
    }

    const entries = stores.get(name) ?? new Map<string, IResponse>();

    stores.set(name, entries);

    return {
      addAll: async (requests: ReadonlyArray<IRequest>): Promise<void> => {
        const responses = await Promise.all(requests.map(fetch));

        if (responses.some(response => !response.ok)) {
          throw new TypeError("Request failed");
        }

        requests.forEach((request, index) => entries.set(request.url, responses[index] as IResponse));
      },
      add: async (url: string): Promise<void> => {
        const response = await fetch(new Request(url));

        if (!response.ok) {
          throw new TypeError("Request failed");
        }

        entries.set(url, response);
      },
      match: async (url: string): Promise<IResponse | undefined> => entries.get(url),
      put: async (url: string, response: IResponse): Promise<void> => void entries.set(url, response),
      keys: async (): Promise<Array<{ url: string }>> => Array.from(entries.keys(), url => ({ url })),
      delete: async (request: { url: string }): Promise<boolean> => entries.delete(request.url),
    };
  };

  /**
   * @description
   * A request the worker makes itself, from an address relative to its own
   */
  class Request implements IRequest {
    readonly url: string;
    readonly method = "GET";
    readonly headers = new Headers();
    readonly cache: string | undefined;

    constructor(input: string, init?: { cache?: string }) {
      this.url = new URL(input, location).href;
      this.cache = init?.cache;
    }
  }

  const self = {
    location: new URL(location),
    registration,
    clients: {
      matchAll: async (): Promise<Array<IWindow>> => [...windows],
      claim: async (): Promise<void> => void (state.claimed = true),
    },
    skipWaiting: async (): Promise<void> => void (state.skipped = true),
    addEventListener: (type: string, listener: (event: unknown) => void): void => void listeners.set(type, [...listeners.get(type) ?? [], listener]),
  };

  /**
   * @description
   * Tell the worker of an event, and wait for everything it does about it
   *
   * @param type - The kind of event
   * @param init - What the event holds
   * @returns How the worker dealt with it
   */
  const dispatch = async (type: string, init: Record<string, unknown> = {}): Promise<IOutcome> => {
    const waits: Array<Promise<unknown>> = [];
    const answers: Array<Promise<IResponse>> = [];

    const event = {
      ...init,
      waitUntil: (wait: Promise<unknown>) => void waits.push(wait),
      respondWith: (answer: Promise<IResponse>) => void answers.push(answer),
    };

    listeners.get(type)?.forEach(listener => listener(event));
    await Promise.all(waits);

    const [answer] = answers;

    return answer === undefined ? { answered: false, response: null } : { answered: true, response: await answer };
  };

  runInNewContext(source, { self, caches: { open, has: async (name: string) => stores.has(name), keys: async () => [...stores.keys()], delete: async (name: string) => stores.delete(name) }, fetch, Request, URL });

  return {
    server,
    edge,
    caches: stores,
    asked,
    windows,
    registration,
    state,
    dispatch,
    request: async (url, method = "GET", headers = {}) => dispatch("fetch", { request: { url, method, headers: new Headers(headers) } }),
  };
}

const FILES = ["assets/index-abc.js", "assets/worker-def.js", "favicon.svg", "index.html", "site.webmanifest"];
const ORIGIN = "https://satd.test";

/**
 * @description
 * Run the worker of the build the tests share, with a server that has every file of that build
 *
 * @param version - The version of the build
 * @param location - The address the worker was fetched from
 * @returns The world the worker runs in
 */
function runBuild(version: string = "one", location: string = `${ORIGIN}/sw.js`): IWorld {
  const world = runWorker(createServiceWorker(FILES, version), location);
  const root = new URL("./", location).href;

  world.server.set(root, `page of ${version}`);
  FILES.filter(file => file !== "index.html").forEach(file => world.server.set(`${root}${file}`, `${file} of ${version}`));

  return world;
}

describe("the service worker of a build", () => {
  describe("as it is installed", () => {
    it("should keep every file of the build in a cache named after its version, the page under the address of its folder", async () => {
      const world = runBuild();

      await world.dispatch("install");

      expect([...world.caches.keys()]).toEqual(["satd-one"]);
      expect([...world.caches.get("satd-one")?.keys() ?? []]).toEqual([
        `${ORIGIN}/assets/index-abc.js`,
        `${ORIGIN}/assets/worker-def.js`,
        `${ORIGIN}/favicon.svg?one`,
        `${ORIGIN}/?one`,
        `${ORIGIN}/site.webmanifest?one`,
      ]);
      expect(world.caches.get("satd-one")?.get(`${ORIGIN}/?one`)?.body).toBe("page of one");
    });

    it("should ask the server anew for each file that can be another in another build, past what the browser has of it, and take the others from the browser", async () => {
      const world = runBuild();

      await world.dispatch("install");

      expect(world.asked.map(request => [request.url, request.cache])).toEqual([
        [`${ORIGIN}/assets/index-abc.js`, "default"],
        [`${ORIGIN}/assets/worker-def.js`, "default"],
        [`${ORIGIN}/favicon.svg?one`, "reload"],
        [`${ORIGIN}/?one`, "reload"],
        [`${ORIGIN}/site.webmanifest?one`, "reload"],
      ]);
    });

    it("should keep the page of its own build while a cache on the way to the server still has the one before", async () => {
      const world = runBuild("two");

      world.edge.set(`${ORIGIN}/`, "page of one");
      world.edge.set(`${ORIGIN}/?one`, "page of one");
      await world.dispatch("install");

      expect((await world.request(`${ORIGIN}/`)).response?.body).toBe("page of two");
    });

    it("should not be installed when a file of the build is missing", async () => {
      const world = runBuild();

      world.server.delete(`${ORIGIN}/assets/worker-def.js`);

      await expect(world.dispatch("install")).rejects.toThrow();
    });

    it("should not be installed with no network", async () => {
      const world = runBuild();

      world.state.online = false;

      await expect(world.dispatch("install")).rejects.toThrow();
    });

    it("should wait, and not take the place of the worker that is there by itself", async () => {
      const world = runBuild();

      await world.dispatch("install");

      expect(world.state.skipped).toBe(false);
    });

    it("should keep the files of a build served under a path under that path", async () => {
      const world = runBuild("one", `${ORIGIN}/satd/sw.js`);

      await world.dispatch("install");

      expect([...world.caches.get("satd-one")?.keys() ?? []]).toContain(`${ORIGIN}/satd/?one`);
      expect([...world.caches.get("satd-one")?.keys() ?? []]).toEqual([
        `${ORIGIN}/satd/assets/index-abc.js`,
        `${ORIGIN}/satd/assets/worker-def.js`,
        `${ORIGIN}/satd/favicon.svg?one`,
        `${ORIGIN}/satd/?one`,
        `${ORIGIN}/satd/site.webmanifest?one`,
      ]);
    });
  });

  describe("when a window asks to be served by it", () => {
    it("should take the windows that are open for its own, and go on as it was", async () => {
      const world = runBuild();

      await world.dispatch("message", { data: SERVE_MESSAGE, source: openWindow(world, "a", `${ORIGIN}/`) });

      expect(world.state).toMatchObject({ claimed: true, skipped: false });
    });
  });

  describe("when a window asks it to take over", () => {
    it("should take over when that window is the only one open", async () => {
      const world = runBuild();
      const source = openWindow(world, "a", `${ORIGIN}/`);

      await world.dispatch("message", { data: TAKE_OVER_MESSAGE, source });

      expect(world.state.skipped).toBe(true);
      expect(source.messages).toEqual([]);
    });

    it("should go on waiting while another window of the editor is open, and say so to the one that asked", async () => {
      const world = runBuild();
      const source = openWindow(world, "a", `${ORIGIN}/`);
      const other = openWindow(world, "b", `${ORIGIN}/?source=pwa`);

      await world.dispatch("message", { data: TAKE_OVER_MESSAGE, source });

      expect(world.state.skipped).toBe(false);
      expect(source.messages).toEqual([HELD_MESSAGE]);
      expect(other.messages).toEqual([]);
    });

    it("should not count a window that shows something else of the same address", async () => {
      const world = runBuild("one", `${ORIGIN}/satd/sw.js`);
      const source = openWindow(world, "a", `${ORIGIN}/satd/`);

      openWindow(world, "b", `${ORIGIN}/another/`);
      await world.dispatch("message", { data: TAKE_OVER_MESSAGE, source });

      expect(world.state.skipped).toBe(true);
    });

    it("should do nothing about any other message", async () => {
      const world = runBuild();
      const source = openWindow(world, "a", `${ORIGIN}/`);

      await world.dispatch("message", { data: "satd:anything", source });
      await world.dispatch("message", { data: { type: TAKE_OVER_MESSAGE }, source });

      expect(world.state).toMatchObject({ claimed: false, skipped: false });
      expect(source.messages).toEqual([]);
    });
  });

  describe("once it has taken over", () => {
    it("should delete the caches of the other versions, and no cache that is not the editor's", async () => {
      const world = runBuild("two");

      world.caches.set("satd-one", new Map());
      world.caches.set("satd-zero", new Map());
      world.caches.set("another", new Map());
      await world.dispatch("install");
      await world.dispatch("activate");

      expect([...world.caches.keys()].sort()).toEqual(["another", "satd-two"]);
    });

    it("should take the windows that are open for its own", async () => {
      const world = runBuild();

      await world.dispatch("install");
      await world.dispatch("activate");

      expect(world.state.claimed).toBe(true);
    });

    it.each(["installing", "waiting"] as const)("should delete nothing while a newer worker is %s, whose cache is among the others", async (stage) => {
      const world = runBuild("two");

      world.caches.set("satd-one", new Map());
      world.caches.set("satd-three", new Map());
      world.registration[stage] = {};
      await world.dispatch("install");
      await world.dispatch("activate");

      expect([...world.caches.keys()].sort()).toEqual(["satd-one", "satd-three", "satd-two"]);
      expect(world.state.claimed).toBe(true);
    });
  });

  describe("when a page asks for something", () => {
    let world: IWorld;

    beforeEach(async () => {
      world = runBuild();
      await world.dispatch("install");
      await world.dispatch("activate");
      world.asked.length = 0;
    });

    it("should answer for a file of the build with what it kept, and ask the network nothing", async () => {
      const outcome = await world.request(`${ORIGIN}/assets/index-abc.js`);

      expect(outcome).toMatchObject({ answered: true, response: { ok: true, body: "assets/index-abc.js of one" } });
      expect(world.asked).toEqual([]);
    });

    it("should answer the same with no network", async () => {
      world.state.online = false;

      expect((await world.request(`${ORIGIN}/assets/worker-def.js`)).response?.body).toBe("assets/worker-def.js of one");
      expect((await world.request(`${ORIGIN}/`)).response?.body).toBe("page of one");
      expect(world.asked).toEqual([]);
    });

    it("should answer for the page with what it kept, not with what the server has now", async () => {
      world.server.set(`${ORIGIN}/`, "page of two");

      expect((await world.request(`${ORIGIN}/`)).response?.body).toBe("page of one");
    });

    it("should answer with the page whatever follows its address, and under the name of its file", async () => {
      expect((await world.request(`${ORIGIN}/?source=pwa#top`)).response?.body).toBe("page of one");
      expect((await world.request(`${ORIGIN}/index.html`)).response?.body).toBe("page of one");
      expect((await world.request(`${ORIGIN}/index.html?source=pwa`)).response?.body).toBe("page of one");
      expect(world.asked).toEqual([]);
    });

    it("should leave alone a request that is not a GET", async () => {
      expect(await world.request(`${ORIGIN}/`, "POST")).toEqual({ answered: false, response: null });
      expect(await world.request(`${ORIGIN}/assets/index-abc.js`, "HEAD")).toEqual({ answered: false, response: null });
    });

    it("should leave alone a request for a part of a file, which what it kept whole does not answer", async () => {
      expect(await world.request(`${ORIGIN}/favicon.svg`, "GET", { Range: "bytes=0-9" })).toEqual({ answered: false, response: null });
      expect(world.asked).toEqual([]);
    });

    it("should leave alone a request for another address", async () => {
      expect((await world.request("https://github.com/eoussama/satd")).answered).toBe(false);
      expect((await world.request("https://another.test/assets/index-abc.js")).answered).toBe(false);
      expect((await world.request("http://satd.test/assets/index-abc.js")).answered).toBe(false);
    });

    it("should leave alone a request for what the build does not have, the worker itself among it", async () => {
      expect((await world.request(`${ORIGIN}/assets/index-xyz.js`)).answered).toBe(false);
      expect((await world.request(`${ORIGIN}/api/projects`)).answered).toBe(false);
      expect((await world.request(`${ORIGIN}/sw.js`)).answered).toBe(false);
      expect(world.asked).toEqual([]);
    });

    it("should keep a picture of San Andreas once it was asked for, and answer with it from then on, with no network and in a later version", async () => {
      const later = { "backgrounds/desert.webp": "aaa", "backgrounds/base.webp": "bbb" };
      const picture = `${ORIGIN}/backgrounds/desert.webp`;
      const pictured = runWorker(createServiceWorker(FILES, "one", later));

      pictured.server.set(picture, "the desert");

      expect((await pictured.request(picture)).response?.body).toBe("the desert");
      expect(pictured.asked.map(request => request.url)).toEqual([`${picture}?aaa`]);

      pictured.state.online = false;

      expect((await pictured.request(picture)).response?.body).toBe("the desert");
      expect(pictured.asked).toHaveLength(1);
      await expect(pictured.request(`${ORIGIN}/backgrounds/base.webp`)).rejects.toThrow("Failed to fetch");

      await pictured.dispatch("activate");

      expect(Array.from(pictured.caches.get("satd-pictures")?.keys() ?? [])).toEqual([`${picture}?aaa`]);
    });

    it("should keep the languages that were spoken before as a new version comes, and no other", async () => {
      const spoken = runWorker(createServiceWorker(FILES, "two", { "assets/texts-de-22222222.js": "de", "assets/texts-fr-22222222.js": "fr" }));

      FILES.forEach(file => spoken.server.set(`${ORIGIN}/${file === "index.html" ? "" : file}`, file));
      spoken.server.set(`${ORIGIN}/assets/texts-de-22222222.js`, "neu");
      spoken.server.set(`${ORIGIN}/assets/texts-fr-22222222.js`, "nouveau");
      spoken.caches.set("satd-pictures", new Map([[`${ORIGIN}/assets/texts-de-11111111.js?old`, { ok: true, body: "alt" }]]));
      await spoken.dispatch("install");

      expect(Array.from(spoken.caches.get("satd-pictures")?.keys() ?? [])).toEqual([`${ORIGIN}/assets/texts-de-11111111.js?old`, `${ORIGIN}/assets/texts-de-22222222.js?de`]);

      spoken.server.delete(`${ORIGIN}/assets/texts-de-22222222.js`);

      // One that cannot be had stops nothing.
      await expect(spoken.dispatch("install")).resolves.not.toThrow();
    });

    it("should let go of a picture that is another one now, or is gone from this version", async () => {
      const pictured = runWorker(createServiceWorker(FILES, "two", { "backgrounds/desert.webp": "ccc" }));

      pictured.caches.set("satd-pictures", new Map([[`${ORIGIN}/backgrounds/desert.webp?aaa`, { ok: true, body: "old" }], [`${ORIGIN}/backgrounds/desert.webp?ccc`, { ok: true, body: "new" }], [`${ORIGIN}/backgrounds/base.webp?bbb`, { ok: true, body: "gone" }]]));
      await pictured.dispatch("activate");

      expect(Array.from(pictured.caches.get("satd-pictures")?.keys() ?? [])).toEqual([`${ORIGIN}/backgrounds/desert.webp?ccc`]);
    });

    it("should keep nothing of a picture the server does not have, and show one the browser has no caches for", async () => {
      const pictured = runWorker(createServiceWorker(FILES, "one", { "backgrounds/desert.webp": "aaa" }));

      expect((await pictured.request(`${ORIGIN}/backgrounds/desert.webp`)).response?.ok).toBe(false);
      expect(pictured.caches.get("satd-pictures")?.size).toBe(0);

      pictured.state.readable = false;
      pictured.server.set(`${ORIGIN}/backgrounds/desert.webp`, "the desert");

      expect((await pictured.request(`${ORIGIN}/backgrounds/desert.webp`)).response?.body).toBe("the desert");
    });

    it("should ask the network for a file of the build its cache lost, and keep nothing of the answer", async () => {
      world.caches.get("satd-one")?.delete(`${ORIGIN}/favicon.svg?one`);

      expect((await world.request(`${ORIGIN}/favicon.svg`)).response?.body).toBe("favicon.svg of one");
      expect(world.asked).toMatchObject([{ url: `${ORIGIN}/favicon.svg`, method: "GET" }]);
      expect(world.caches.get("satd-one")?.has(`${ORIGIN}/favicon.svg?one`)).toBe(false);
    });

    it("should ask the network for a file of the build when the browser cannot read its caches", async () => {
      world.state.readable = false;

      expect((await world.request(`${ORIGIN}/`)).response?.body).toBe("page of one");
      expect(world.asked).toMatchObject([{ url: `${ORIGIN}/`, method: "GET" }]);
    });

    it("should answer from the cache of its own version while another version has one", async () => {
      world.caches.set("satd-two", new Map([[`${ORIGIN}/?two`, { ok: true, body: "page of two" }]]));

      expect((await world.request(`${ORIGIN}/`)).response?.body).toBe("page of one");
    });

    it("should answer for a build served under a path, and leave alone what is beside that path", async () => {
      const nested = runBuild("one", `${ORIGIN}/satd/sw.js`);

      await nested.dispatch("install");

      expect((await nested.request(`${ORIGIN}/satd/?source=pwa`)).response?.body).toBe("page of one");
      expect((await nested.request(`${ORIGIN}/satd/favicon.svg`)).response?.body).toBe("favicon.svg of one");
      expect((await nested.request(`${ORIGIN}/`)).answered).toBe(false);
      expect((await nested.request(`${ORIGIN}/favicon.svg`)).answered).toBe(false);
    });
  });
});

describe("the files of a build", () => {
  let root: string;

  beforeEach(async () => {
    root = await mkdtemp(join(tmpdir(), "satd-build-"));
    await mkdir(join(root, "assets"));
    await writeFile(join(root, "index.html"), "<!doctype html>");
    await writeFile(join(root, "favicon.svg"), "<svg />");
    await writeFile(join(root, "assets", "index-abc.js"), "export {};");
  });

  afterEach(async () => {
    await rm(root, { recursive: true });
  });

  it("should be listed from the root of the build with forward slashes, in the same order every time", async () => {
    expect(await listFiles(root)).toEqual(["assets/index-abc.js", "favicon.svg", "index.html"]);
  });

  it("should not list what the editor never asks for, such as the picture a link to it is shown with", async () => {
    await writeFile(join(root, "robots.txt"), "User-agent: *");
    await writeFile(join(root, "social.png"), "picture");

    expect(await listFiles(root)).toEqual(["assets/index-abc.js", "favicon.svg", "index.html"]);
  });

  it("should not list what lies beside the pictures of San Andreas to be read, and have the pictures kept later than the rest", async () => {
    await mkdir(join(root, "backgrounds/small"), { recursive: true });
    await mkdir(join(root, "backgrounds/licenses"), { recursive: true });
    await Promise.all(["README.md", "desert.webp", "small/desert.webp", "licenses/libsamp.txt"].map(async file => writeFile(join(root, "backgrounds", file), file)));

    expect((await listFiles(root)).filter(file => file.startsWith("backgrounds/"))).toEqual(["backgrounds/desert.webp", "backgrounds/small/desert.webp"]);

    await writeServiceWorker(root);

    const source = await readFile(join(root, WORKER_FILE), "utf8");
    const [, urls = ""] = /^const URLS = (.*);$/m.exec(source) ?? [];

    expect(urls).toContain("./backgrounds/small/desert.webp");
    expect(urls).not.toContain("./backgrounds/desert.webp");
    expect(source).toMatch(/const LATER = new Map\(Object\.entries\(\{"backgrounds\/desert\.webp":"[\da-f]{12}"\}\)/);
  });

  it("should not list the worker itself", async () => {
    await writeFile(join(root, WORKER_FILE), "// the worker");

    expect(await listFiles(root)).toEqual(["assets/index-abc.js", "favicon.svg", "index.html"]);
  });

  it("should make the same version twice", async () => {
    const files = await listFiles(root);

    expect(await hashFiles(root, files)).toMatch(/^[0-9a-f]{12}$/);
    expect(await hashFiles(root, files)).toBe(await hashFiles(root, files));
  });

  it("should make another version when a file holds something else", async () => {
    const files = await listFiles(root);
    const before = await hashFiles(root, files);

    await writeFile(join(root, "favicon.svg"), "<svg></svg>");

    expect(await hashFiles(root, files)).not.toBe(before);
  });

  it("should make another version when a file is called something else", async () => {
    const before = await hashFiles(root, await listFiles(root));

    await rm(join(root, "assets", "index-abc.js"));
    await writeFile(join(root, "assets", "index-xyz.js"), "export {};");

    expect(await hashFiles(root, await listFiles(root))).not.toBe(before);
  });

  it("should have their worker written at the root, for the version they make", async () => {
    const version = await writeServiceWorker(root);
    const source = await readFile(join(root, WORKER_FILE), "utf8");

    expect(version).toBe(await hashFiles(root, await listFiles(root)));
    expect(source).toBe(createServiceWorker(["assets/index-abc.js", "favicon.svg", "index.html"], version));
  });

  it("should have the same worker written over the one that is there, and another once a file changed", async () => {
    const first = await writeServiceWorker(root);
    const second = await writeServiceWorker(root);

    await writeFile(join(root, "index.html"), "<!doctype html><title>SATD</title>");

    expect(second).toBe(first);
    expect(await writeServiceWorker(root)).not.toBe(first);
  });

  it("should have their worker written by the plugin once a build is over, into the folder the build went to", async () => {
    const plugin = serviceWorker();

    await rm(join(root, "assets"), { recursive: true });
    await mkdir(join(root, "out", "assets"), { recursive: true });
    await writeFile(join(root, "out", "index.html"), "<!doctype html>");
    (plugin.configResolved as (config: unknown) => void)({ root, build: { outDir: "out" } });
    await (plugin.closeBundle as () => Promise<void>)();

    expect(plugin.apply).toBe("build");
    expect(await readFile(join(root, "out", WORKER_FILE), "utf8")).toContain(JSON.stringify(["./"]));
  });

  it("should be left alone by the plugin when the build failed, so that what is told is what failed", async () => {
    const plugin = serviceWorker();

    (plugin.configResolved as (config: unknown) => void)({ root, build: { outDir: "out" } });

    await expect((plugin.closeBundle as (error: Error) => Promise<void>)(new Error("Build failed"))).resolves.toBeUndefined();
  });
});
