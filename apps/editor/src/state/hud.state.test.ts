import type { IHudImage } from "../core/types/hud.type.ts";

import { EHudPart } from "@satd/hud";
import { describe, expect, it, vi } from "vitest";
import { useHudStore } from "./hud.state.ts";



/**
 * @description
 * A picture of the chat
 */
const CHAT: IHudImage = { part: EHudPart.CHAT, isOver: true, rect: { x: 0, y: 0, width: 10, height: 10 }, image: document.createElement("canvas") };

describe("the store of the pictures of the HUD", () => {
  it("should start with none", () => {
    expect(useHudStore.getState().images).toEqual([]);
  });

  it("should take the pictures that show, and tell nobody of the same ones", () => {
    const listener = vi.fn();
    const stop = useHudStore.subscribe(listener);

    useHudStore.getState().show([CHAT]);
    useHudStore.getState().show([CHAT]);

    expect(useHudStore.getState().images).toEqual([CHAT]);
    expect(listener).toHaveBeenCalledOnce();

    useHudStore.getState().show([{ ...CHAT }]);
    useHudStore.getState().show([]);

    expect(listener).toHaveBeenCalledTimes(3);
    stop();
  });
});
