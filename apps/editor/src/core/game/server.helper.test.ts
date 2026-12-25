import type { TGameReply } from "../types/game-channel.type.ts";
import type { IGameProgress, IGameRead, IGameService, ITextureBundle } from "../types/game.type.ts";

import { describe, expect, it, vi } from "vitest";

import { EGameCall } from "../enums/game-call.enum.ts";
import { EGameReading } from "../enums/game-reading.enum.ts";
import { serveGame } from "./server.helper.ts";



const NEEDS = { sheets: [], sprites: [], buttons: [] };
const BUNDLE: ITextureBundle = { sheets: [], sprites: [], buttons: [], problems: [] };
const READ: IGameRead = { report: null, refused: null, changed: [], added: [] };
const STEP: IGameProgress = { done: 1, total: 2, path: "data/fonts.dat" };

/**
 * @description
 * Serve a service that answers what a test gives it, and collect what is sent back to the page
 *
 * @param service - What the service answers, for the requests the test makes
 * @returns What takes a request of the page, and every message that was sent back so far
 */
function serve(service: Partial<IGameService>): { ask: ReturnType<typeof serveGame>; replies: Array<TGameReply> } {
  const replies: Array<TGameReply> = [];

  return { ask: serveGame(service as IGameService, reply => replies.push(reply)), replies };
}

describe("the worker's side of the channel to the page", () => {
  it("should send what the service gives back under the number of the request", async () => {
    const { ask, replies } = serve({ textures: async () => BUNDLE, forget: async () => {} });

    await ask({ id: 7, call: EGameCall.TEXTURES, needs: NEEDS });
    await ask({ id: 8, call: EGameCall.FORGET });

    expect(replies).toEqual([{ id: 7, result: BUNDLE }, { id: 8, result: undefined }]);
  });

  it("should say how far a reading is under its number, before what it came to", async () => {
    const { ask, replies } = serve({
      read: async (_files, _reading, onProgress) => {
        onProgress(STEP);

        return READ;
      },
    });

    await ask({ id: 3, call: EGameCall.READ, files: [], reading: EGameReading.REPLACE });

    expect(replies).toEqual([{ id: 3, progress: STEP }, { id: 3, result: READ }]);
  });

  it("should answer one request at a time, in the order they arrive", async () => {
    const steps: Array<string> = [];
    const forget = vi.fn(async () => {});

    const { ask } = serve({
      textures: async () => {
        steps.push("textures start");
        await new Promise(resolve => setTimeout(resolve, 5));
        steps.push("textures end");

        return BUNDLE;
      },
      read: async () => {
        steps.push("read");

        return READ;
      },
      forget,
    });

    await Promise.all([ask({ id: 1, call: EGameCall.TEXTURES, needs: NEEDS }), ask({ id: 2, call: EGameCall.READ, files: [], reading: EGameReading.REPLACE }), ask({ id: 3, call: EGameCall.FORGET })]);

    expect(steps).toEqual(["textures start", "textures end", "read"]);
    expect(forget).toHaveBeenCalledOnce();
  });

  it("should answer a request the service fails with why, and go on with the next", async () => {
    const restore = vi.fn<IGameService["restore"]>(async () => null).mockRejectedValueOnce(new Error("The storage of this browser failed."));
    const { ask, replies } = serve({ restore });

    await ask({ id: 1, call: EGameCall.RESTORE });
    await ask({ id: 2, call: EGameCall.RESTORE });

    expect(replies).toEqual([{ id: 1, failure: "The storage of this browser failed." }, { id: 2, result: null }]);
  });
});
