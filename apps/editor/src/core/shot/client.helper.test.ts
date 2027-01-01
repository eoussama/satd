import type { IShotRequest, TShotReply } from "../types/shot.type.ts";

import { getSpoken } from "@satd/language";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { EBackground } from "../enums/background.enum.ts";
import { paintInWorker } from "./client.helper.ts";



const REQUEST: IShotRequest = {
  list: { commands: [], flushes: [], textdraws: [] },
  screen: { width: 1, height: 1 },
  crop: { x: 0, y: 0, width: 1, height: 1 },
  textures: { sheets: [], sprites: [], buttons: [] },
  previews: [],
  backdrop: null,
  under: [],
  over: [],
};

let workers: Array<FakeWorker>;

/**
 * @description
 * A worker that does nothing but what the test has it say
 */
class FakeWorker extends EventTarget {
  readonly sent: Array<ReadonlyArray<unknown>> = [];

  terminated = false;

  public constructor() {
    super();
    workers.push(this);
  }

  /**
   * @description
   * Take note of what the page sends
   *
   * @param args - What it sends
   */
  public postMessage(...args: ReadonlyArray<unknown>): void {
    this.sent.push(args);
  }

  /**
   * @description
   * Take note that the page let go of the worker
   */
  public terminate(): void {
    this.terminated = true;
  }

  /**
   * @description
   * Answer the page
   *
   * @param data - What the worker says
   */
  public reply(data: TShotReply): void {
    this.dispatchEvent(new MessageEvent("message", { data }));
  }
}

describe("the worker a picture is painted in", () => {
  beforeEach(() => {
    workers = [];
    vi.stubGlobal("Worker", FakeWorker);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be handed the picture that lies behind the TextDraws, give the painting, and be let go of", async () => {
    const image = {} as ImageBitmap;
    const backdrop = { kind: EBackground.PICTURE, color: 0, squares: [0, 0], isCover: false, image } as const;
    const painting = paintInWorker({ ...REQUEST, backdrop }, new AbortController().signal);
    const painted = { png: new Uint8Array(1), skipped: [] };

    expect(workers[0]?.sent).toEqual([[getSpoken()], [{ ...REQUEST, backdrop }, { transfer: [image] }]]);

    workers[0]?.reply({ painted });

    await expect(painting).resolves.toBe(painted);
    expect(workers[0]?.terminated).toBe(true);
  });

  it("should fail with why the painting did, and be let go of", async () => {
    const painting = paintInWorker(REQUEST, new AbortController().signal);

    workers[0]?.reply({ failure: "A surface cannot be 0 by 0" });

    await expect(painting).rejects.toThrow("A surface cannot be 0 by 0");
    expect(workers[0]?.terminated).toBe(true);
  });

  it("should say what it can when it breaks down without a word", async () => {
    const painting = paintInWorker(REQUEST, new AbortController().signal);

    workers[0]?.dispatchEvent(new Event("error"));

    await expect(painting).rejects.toThrow("more than this browser has memory for");
  });

  it("should be stopped in the middle once the picture is no longer wanted, and never started after that", async () => {
    const controller = new AbortController();
    const painting = paintInWorker(REQUEST, controller.signal);

    controller.abort();

    await expect(painting).rejects.toThrow();
    expect(workers[0]?.terminated).toBe(true);

    await expect(paintInWorker(REQUEST, controller.signal)).rejects.toThrow();
    expect(workers).toHaveLength(1);
  });
});
