import type { TNullable } from "@eoussama/core";

import type { TGameReply, TGameRequest, TGameWorker } from "../types/game-channel.type.ts";
import type { IGameProgress, IGameService } from "../types/game.type.ts";

import { EFontSheet } from "@satd/fonts";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { createCustom } from "../../test/custom.ts";
import { createPreviewCommand } from "../../test/preview.ts";
import { EArchiveReach } from "../enums/archive-reach.enum.ts";
import { EGameCall } from "../enums/game-call.enum.ts";
import { EGameReading } from "../enums/game-reading.enum.ts";
import { createGameClient } from "./client.helper.ts";
import { serveGame } from "./server.helper.ts";



const REPORT = { root: "GTA San Andreas", readAt: 1000, parts: [], problems: [], data: null, isStock: false, sheets: null, libraries: [], archives: EArchiveReach.NONE, files: 2, bytes: 10, unkept: null };
const ANSWER = { picture: null, lack: null, reasons: ["Nothing shows."] };
const NAMES = { ids: Int32Array.from([1500, 1501]), names: "crate\nbush" };
const BUNDLE = { sheets: [], sprites: [], buttons: [], problems: [] };

/**
 * @description
 * Make a service that does nothing and answers with the same things every time, for a test to watch what it is asked
 *
 * @returns The service, each of whose functions is watched
 */
function createService(): { [K in keyof IGameService]: ReturnType<typeof vi.fn<IGameService[K]>> } {
  return {
    read: vi.fn<IGameService["read"]>(async (_files, _reading, onProgress) => {
      onProgress({ done: 0, total: 2, path: "data/fonts.dat" });
      onProgress({ done: 2, total: 2, path: null });

      return { report: REPORT, refused: null, changed: ["data/fonts.dat"], added: [] };
    }),
    attach: vi.fn<IGameService["attach"]>(async () => REPORT),
    restore: vi.fn<IGameService["restore"]>(async () => REPORT),
    forget: vi.fn<IGameService["forget"]>(async () => {}),
    textures: vi.fn<IGameService["textures"]>(async () => BUNDLE),
    preview: vi.fn<IGameService["preview"]>(async () => ANSWER),
    portrait: vi.fn<IGameService["portrait"]>(async () => null),
    keep: vi.fn<IGameService["keep"]>(async () => null),
    unused: vi.fn<IGameService["unused"]>(async () => []),
    drop: vi.fn<IGameService["drop"]>(async () => ({ files: 1, bytes: 5 })),
    customs: vi.fn<IGameService["customs"]>(async () => []),
    takeCustom: vi.fn<IGameService["takeCustom"]>(async () => ({ entry: null, problems: ["Wrong."] })),
    names: vi.fn<IGameService["names"]>(async () => NAMES),
    library: vi.fn<IGameService["library"]>(async () => ({ textures: [{ name: "white", width: 8, height: 8, hasAlpha: false }], problems: [] })),
    thumbnail: vi.fn<IGameService["thumbnail"]>(async () => ({ width: 1, height: 1, pixels: new Uint8ClampedArray(4) })),
  };
}

/**
 * @description
 * Make a worker that stands in the same thread as the page: what the page sends it is served by a service a moment later,
 * and what the service sends back reaches the page a moment after that
 *
 * @param service - The service that serves it
 * @returns The worker as the page knows it, what it was sent, and a way to have it break down
 */
function createWorker(service: IGameService): { worker: TGameWorker; sent: Array<TGameRequest>; fail: (message: string | undefined) => void } {
  const target = new EventTarget();
  const sent: Array<TGameRequest> = [];
  const serve = serveGame(service, (reply: TGameReply) => queueMicrotask(() => target.dispatchEvent(new MessageEvent("message", { data: reply }))));
  const worker = {
    postMessage: (request: TGameRequest) => {
      sent.push(request);
      queueMicrotask(() => void serve(request));
    },
    addEventListener: target.addEventListener.bind(target),
  } as unknown as TGameWorker;

  return { worker, sent, fail: message => target.dispatchEvent(Object.assign(new Event("error"), { message })) };
}

describe("the page's side of the channel to the worker that reads the game", () => {
  it("should hand each thing the page asks to the service, with what it was asked with, and settle with what the service gives", async () => {
    const service = createService();
    const client = createGameClient(createWorker(service).worker);
    const needs = { sheets: [EFontSheet.FONT1], sprites: [], buttons: [] };
    const files = [{ path: "models/gta3.img", file: new Blob(["x"]) }];
    const command = createPreviewCommand(411);
    const custom = createCustom(-2000);
    const given = { name: "chair.dff", file: new Blob(["x"]) };

    expect(await client.restore()).toEqual(REPORT);
    expect(await client.attach(files)).toEqual(REPORT);
    expect(await client.textures(needs)).toEqual(BUNDLE);
    expect(await client.preview(command)).toEqual(ANSWER);
    expect(await client.portrait(command, 96)).toBeNull();
    expect(await client.keep([411], ["colt45"])).toBeNull();
    expect(await client.unused([411], ["colt45"])).toEqual([]);
    expect(await client.drop(["models/hud.txd"])).toEqual({ files: 1, bytes: 5 });
    expect(await client.customs([custom])).toEqual([]);
    expect(await client.takeCustom({ model: -2000, base: 1500 }, given, given)).toEqual({ entry: null, problems: ["Wrong."] });
    expect(await client.names()).toEqual(NAMES);
    expect(await client.library("hud")).toEqual({ textures: [{ name: "white", width: 8, height: 8, hasAlpha: false }], problems: [] });
    expect(await client.thumbnail("hud", "white", 48)).toMatchObject({ width: 1, height: 1 });
    expect(await client.forget()).toBeUndefined();

    expect(service.attach).toHaveBeenCalledWith(files);
    expect(service.textures).toHaveBeenCalledWith(needs);
    expect(service.preview).toHaveBeenCalledWith(command);
    expect(service.portrait).toHaveBeenCalledWith(command, 96);
    expect(service.keep).toHaveBeenCalledWith([411], ["colt45"]);
    expect(service.unused).toHaveBeenCalledWith([411], ["colt45"]);
    expect(service.drop).toHaveBeenCalledWith(["models/hud.txd"]);
    expect(service.customs).toHaveBeenCalledWith([custom]);
    expect(service.takeCustom).toHaveBeenCalledWith({ model: -2000, base: 1500 }, given, given);
    expect(service.library).toHaveBeenCalledWith("hud");
    expect(service.thumbnail).toHaveBeenCalledWith("hud", "white", 48);
    expect(service.forget).toHaveBeenCalledOnce();
  });

  it("should hand a listing over to be read, and tell how far the reading is as it goes", async () => {
    const service = createService();
    const client = createGameClient(createWorker(service).worker);
    const files = [{ path: "fonts.dat", file: new Blob(["x"]) }];
    const progress: Array<IGameProgress> = [];
    const read = await client.read(files, EGameReading.REFRESH, step => progress.push(step));

    expect(read).toEqual({ report: REPORT, refused: null, changed: ["data/fonts.dat"], added: [] });
    expect(progress).toEqual([{ done: 0, total: 2, path: "data/fonts.dat" }, { done: 2, total: 2, path: null }]);
    expect(service.read.mock.calls[0]?.slice(0, 2)).toEqual([files, EGameReading.REFRESH]);
  });

  it("should send each request under a number of its own, and give each answer to the one who asked", async () => {
    const service = createService();
    const { worker, sent } = createWorker(service);
    const client = createGameClient(worker);

    service.library.mockImplementation(async library => ({ textures: [{ name: library, width: 1, height: 1, hasAlpha: false }], problems: [] }));

    const [first, second] = await Promise.all([client.library("hud"), client.library("ld_spac")]);

    expect(sent.map(request => request.id)).toEqual([1, 2]);
    expect(sent.every(request => request.call === EGameCall.LIBRARY)).toBe(true);
    expect(first.textures[0]?.name).toBe("hud");
    expect(second.textures[0]?.name).toBe("ld_spac");
  });

  it("should fail the request the service fails, with what it said, and go on answering the others", async () => {
    const service = createService();
    const client = createGameClient(createWorker(service).worker);

    service.restore.mockRejectedValueOnce(new Error("The storage of this browser failed."));

    await expect(client.restore()).rejects.toThrow("The storage of this browser failed.");
    expect(await client.restore()).toEqual(REPORT);
  });

  it("should fail every request that waits when the worker breaks down, and none after", async () => {
    const service = createService();
    const { worker, fail } = createWorker(service);
    const client = createGameClient(worker);
    let release: TNullable<() => void> = null;

    service.restore.mockImplementationOnce(async () => new Promise((resolve) => {
      release = () => resolve(REPORT);
    }));

    const waiting = client.restore();

    await Promise.resolve();
    fail("Script error.");

    await expect(waiting).rejects.toThrow("Script error.");

    (release as TNullable<() => void>)?.();

    expect(await client.restore()).toEqual(REPORT);
  });

  it("should say that the worker stopped when it breaks down without a word", async () => {
    const service = createService();
    const { worker, fail } = createWorker(service);
    const client = createGameClient(worker);

    service.forget.mockImplementationOnce(async () => new Promise(() => {}));

    const waiting = client.forget();

    await Promise.resolve();
    fail("");

    await expect(waiting).rejects.toThrow("What reads the game's files stopped. Try again, or reload SATD.");
  });

  describe("the one worker of the page", () => {
    /**
     * @description
     * What the page was given in place of each worker it started
     */
    const started: Array<ReturnType<typeof createWorker>> = [];

    beforeEach(async () => {
      vi.resetModules();
      await import("@satd/language/english");
      started.length = 0;

      vi.stubGlobal("Worker", class {
        constructor() {
          const standIn = createWorker(createService());

          started.push(standIn);

          return standIn.worker as unknown as object;
        }
      });
    });

    afterEach(() => vi.unstubAllGlobals());

    it("should be started when the game is first asked for, and stay the one that is asked", async () => {
      const { getGameClient } = await import("./client.helper.ts");

      expect(started).toHaveLength(0);

      await getGameClient().restore();
      started[0]?.fail("Script error.");
      await getGameClient().restore();

      expect(started).toHaveLength(1);
    });

    it("should give way to another when it broke down before it ever answered, as one whose file could not be fetched does", async () => {
      const { getGameClient } = await import("./client.helper.ts");
      const asking = getGameClient().restore();

      started[0]?.fail(undefined);

      await expect(asking).rejects.toThrow("What reads the game's files stopped.");
      expect(await getGameClient().restore()).toEqual(REPORT);
      expect(started).toHaveLength(2);
    });
  });

  it("should leave alone an answer nobody waits for", async () => {
    const target = new EventTarget();
    const client = createGameClient({ postMessage: () => {}, addEventListener: target.addEventListener.bind(target) } as unknown as TGameWorker);

    target.dispatchEvent(new MessageEvent("message", { data: { id: 99, result: null } }));

    expect(client).toBeDefined();
  });
});
