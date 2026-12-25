import type { TWindowNote } from "../types/window.type.ts";

import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { FakeChannel, openOtherWindow } from "../../test/windows.ts";
import { WINDOW_CHANNEL } from "../consts/window.const.ts";
import { EWindowMessage } from "../enums/window-message.enum.ts";
import { closeChannel, listenToWindows, tellWindows, WINDOW_ID } from "./channel.helper.ts";



const GONE: TWindowNote = { kind: EWindowMessage.GONE, project: "one" };

describe("the channel between windows", () => {
  beforeEach(() => vi.stubGlobal("BroadcastChannel", FakeChannel));

  afterEach(() => {
    closeChannel();
    vi.unstubAllGlobals();
  });

  it("should tell the others what this window says, and not itself", async () => {
    const other = openOtherWindow(WINDOW_CHANNEL);
    const heard = vi.fn();
    const stop = listenToWindows(heard);

    tellWindows(GONE);
    await vi.waitFor(() => expect(other.heard).toEqual([GONE]));

    expect(heard).not.toHaveBeenCalled();

    stop();
    other.close();
  });

  it("should hear what the others say, until it no longer listens", async () => {
    const other = openOtherWindow(WINDOW_CHANNEL);
    const heard = vi.fn();
    const stop = listenToWindows(heard);

    other.say(GONE);
    await vi.waitFor(() => expect(heard).toHaveBeenCalledWith(GONE));

    stop();
    other.say(GONE);
    await Promise.resolve();

    expect(heard).toHaveBeenCalledOnce();
    other.close();
  });

  it("should say nothing and hear nothing in a browser that has none", () => {
    vi.stubGlobal("BroadcastChannel", undefined);

    expect(() => {
      tellWindows(GONE);
      listenToWindows(() => {})();
    }).not.toThrow();
  });

  it("should call this window something no other is called", () => {
    expect(WINDOW_ID).not.toBe("");
  });
});
