import type { IPart } from "../types/part.type.ts";

import { afterEach, describe, expect, it, vi } from "vitest";

import { REFRESH_WAIT } from "../consts/loading.const.ts";
import { createPart, loadAhead, refreshParts } from "./part.helper.ts";



/**
 * @description
 * Have the page run a script, and the server list the files of the version it has
 *
 * @param script - The address of the script the page runs
 * @param listed - What the service worker the server has says, or null for a server that does not answer
 */
function serve(script: string, listed: string | null): void {
  const element = document.createElement("script");

  element.type = "module";
  // It is only read for its address. The test environment would fetch what stands in the page.
  vi.spyOn(document, "querySelector").mockReturnValue(Object.assign(element, { src: script }));
  vi.spyOn(window, "fetch").mockImplementation(async () => {
    if (listed === null) {
      throw new TypeError("Failed to fetch");
    }

    return new Response(listed);
  });
}

describe("a part of the editor", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("should not be there until it is loaded, and be loaded once", async () => {
    const load = vi.fn(async () => ({ name: "settings" }));
    const part = createPart(load);

    expect(part.get()).toBeNull();
    expect(load).not.toHaveBeenCalled();

    const [error, loaded] = await part.load();

    expect(error).toBeNull();
    expect(part.get()).toBe(loaded);

    await part.load();

    expect(load).toHaveBeenCalledOnce();
  });

  it("should tell of its arrival, whoever asked for it and however often it could not be loaded before", async () => {
    serve("https://satd.test/assets/index-a1.js", null);

    const told = vi.fn();
    const part = createPart(vi.fn(async () => ({ name: "settings" })).mockRejectedValueOnce(new TypeError("Failed to fetch")));

    void part.arrival.then(told);
    await part.load();

    expect(told).not.toHaveBeenCalled();

    await part.load();
    await part.arrival;

    expect(told).toHaveBeenCalledExactlyOnceWith({ name: "settings" });
  });

  describe("that cannot be loaded", () => {
    const load = async (): Promise<object> => {
      throw new TypeError("Failed to fetch dynamically imported module");
    };

    it("should say to check the connection when nothing answers, and be asked for again the next time", async () => {
      serve("https://satd.test/assets/index-a1.js", null);

      const retried = vi.fn(async () => ({ name: "settings" })).mockRejectedValueOnce(new TypeError("Failed to fetch"));
      const part = createPart(retried);

      expect(await part.load()).toMatchObject([{ needsReload: false, message: "Check the connection and try again." }, null]);
      expect(await part.load()).toEqual([null, { name: "settings" }]);
    });

    it("should say the same while the server still has the version that shows", async () => {
      serve("https://satd.test/assets/index-a1.js", "const URLS = [\"./assets/index-a1.js\"];");

      expect((await createPart(load).load())[0]?.needsReload).toBe(false);
      expect(window.fetch).toHaveBeenCalledExactlyOnceWith("./sw.js", { cache: "no-store" });
    });

    it("should say to reload once it fails again though the server has it: some browsers never ask for it a second time", async () => {
      serve("https://satd.test/assets/index-a1.js", null);

      const part = createPart(load);

      await part.load();

      expect((await part.load())[0]?.needsReload).toBe(false);

      serve("https://satd.test/assets/index-a1.js", "const URLS = [\"./assets/index-a1.js\"];");

      expect((await part.load())[0]).toMatchObject({ needsReload: true, message: "Reload SATD to try again: your project is kept." });
    });

    it("should say that a new version took its place once the server has another", async () => {
      serve("https://satd.test/assets/index-a1.js", "const URLS = [\"./assets/index-b2.js\"];");

      const [error] = await createPart(load).load();

      expect(error?.needsReload).toBe(true);
      expect(error?.message).toContain("SATD was updated since this window was opened.");
    });

    it("should not take a server that lists nothing for one with a new version", async () => {
      serve("https://satd.test/assets/index-a1.js", null);
      vi.spyOn(window, "fetch").mockResolvedValue(new Response("Not found", { status: 404 }));

      expect((await createPart(load).load())[0]?.needsReload).toBe(false);
    });
  });

  describe("that the editor is opened again for", () => {
    it("should have been asked for by then with every other script the server has, as the browser would not ask by itself", async () => {
      serve("https://satd.test/assets/index-a1.js", "const URLS = [\"./\",\"./assets/index-a1.js\",\"./assets/SettingsBody-b2.js\",\"./assets/index-c3.css\"];");
      await refreshParts();

      expect(vi.mocked(window.fetch).mock.calls.map(([url]) => url)).toEqual(["./sw.js", "./assets/index-a1.js", "./assets/SettingsBody-b2.js"]);
    });

    it("should not be waited for without an end", async () => {
      vi.useFakeTimers();
      vi.spyOn(window, "fetch").mockImplementation(async url => url === "./sw.js" ? new Response("const URLS = [\"./assets/index-a1.js\"];") : new Promise(() => {}));

      const done = vi.fn();
      const refreshing = refreshParts().then(done);

      await vi.advanceTimersByTimeAsync(REFRESH_WAIT - 1);

      expect(done).not.toHaveBeenCalled();

      await vi.advanceTimersByTimeAsync(1);
      await refreshing;

      expect(done).toHaveBeenCalledOnce();
      vi.useRealTimers();
    });

    it("should be asked for no further when the server does not answer", async () => {
      serve("https://satd.test/assets/index-a1.js", null);
      await refreshParts();

      expect(window.fetch).toHaveBeenCalledOnce();
    });
  });

  describe("that is loaded ahead", () => {
    /**
     * @description
     * Make parts that take note of the order they are loaded in
     *
     * @param order - The list that takes note
     * @param names - What each part is called
     * @returns The parts
     */
    function createParts(order: Array<string>, names: ReadonlyArray<string>): Array<IPart<object>> {
      return names.map(name => createPart(async () => {
        order.push(name);

        return { name };
      }));
    }

    it("should be loaded one after another, each once the page has nothing else to do", async () => {
      const order: Array<string> = [];

      vi.stubGlobal("requestIdleCallback", (callback: () => void) => {
        order.push("idle");
        callback();
      });
      await loadAhead(createParts(order, ["text", "settings"]));

      expect(order).toEqual(["idle", "text", "idle", "settings"]);
    });

    it("should be loaded in a browser that does not tell when it has nothing to do", async () => {
      const order: Array<string> = [];

      vi.stubGlobal("requestIdleCallback", undefined);
      await loadAhead(createParts(order, ["text", "settings"]));

      expect(order).toEqual(["text", "settings"]);
    });

    it("should be given up on once one cannot be loaded, and be loaded when it is asked for", async () => {
      const order: Array<string> = [];
      const [settings] = createParts(order, ["settings"]);

      serve("https://satd.test/assets/index-a1.js", null);
      await loadAhead([createPart(vi.fn(async () => ({ name: "text" })).mockRejectedValue(new Error("Offline"))), settings!]);

      expect(settings?.get()).toBeNull();

      await settings?.load();

      expect(order).toEqual(["settings"]);
    });
  });
});
