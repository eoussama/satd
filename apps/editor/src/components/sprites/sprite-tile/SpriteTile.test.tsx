import type { IGameService } from "../../../core/types/game.type.ts";

import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useGameStore } from "../../../state/game.state.ts";
import { getRecording } from "../../../test/context.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import { TEST_SERVICE } from "../../../test/service.ts";
import SpriteTile from "./SpriteTile.tsx";



vi.mock("../../../core/game/client.helper.ts", async () => ({ getGameClient: (await import("../../../test/service.ts")).getTestService }));

const TEXTURE = { name: "chit", width: 32, height: 16, hasAlpha: true };
const THUMBNAIL = { width: 2, height: 1, pixels: new Uint8ClampedArray(8) };

let thumbnail: ReturnType<typeof vi.fn<IGameService["thumbnail"]>>;

/**
 * @description
 * Count the pictures a tile has drawn on its canvas
 *
 * @returns How many pictures were put on the canvas of the tile
 */
function drawn(): number {
  const canvas = document.querySelector("canvas");

  return canvas === null ? 0 : getRecording(canvas).calls.filter(call => call.method === "putImageData").length;
}

describe("the sprite tile", () => {
  beforeEach(() => {
    thumbnail = vi.fn<IGameService["thumbnail"]>(async () => THUMBNAIL);
    TEST_SERVICE.current = { thumbnail } as unknown as IGameService;
    useGameStore.getState().take({ ...TEST_REPORT });

    // The test environment has an observer that never tells of anything. A browser without one is what most tests stand for.
    vi.stubGlobal("IntersectionObserver", undefined);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("should be a button named after the text of the sprite and the size of the texture", () => {
    render(<SpriteTile library="LD_BEAT" texture={TEXTURE} isStop selected={false} onPick={() => {}} />);

    const tile = screen.getByRole("button", { name: "LD_BEAT:chit 32 × 16" });

    expect(tile.textContent).toBe("chit 32 × 16");
    expect(tile.getAttribute("aria-pressed")).toBe("false");
  });

  it("should be marked while its texture is the one the sprite names", () => {
    render(<SpriteTile library="LD_BEAT" texture={TEXTURE} isStop selected onPick={() => {}} />);

    expect(screen.getByRole("button").getAttribute("aria-pressed")).toBe("true");
  });

  it("should pick its texture when it is clicked", () => {
    const onPick = vi.fn();

    render(<SpriteTile library="LD_BEAT" texture={TEXTURE} isStop selected={false} onPick={onPick} />);
    fireEvent.click(screen.getByRole("button"));

    expect(onPick).toHaveBeenCalledOnce();
  });

  it("should draw the small picture of its texture, at once in a browser that cannot tell when the tile shows", async () => {
    render(<SpriteTile library="LD_BEAT" texture={TEXTURE} isStop selected={false} onPick={() => {}} />);

    await waitFor(() => expect(drawn()).toBe(1));

    expect(thumbnail).toHaveBeenCalledWith("LD_BEAT", "chit", expect.any(Number));
    expect([document.querySelector("canvas")?.width, document.querySelector("canvas")?.height]).toEqual([2, 1]);
  });

  it("should show a small texture larger than it is, and one with no room to grow as it is", () => {
    const { rerender } = render(<SpriteTile library="LD_BEAT" texture={TEXTURE} isStop selected={false} onPick={() => {}} />);

    expect(document.querySelector("canvas")?.style.width).toBe("64px");
    expect(document.querySelector("canvas")?.style.imageRendering).toBe("pixelated");

    rerender(<SpriteTile library="LD_BEAT" texture={{ ...TEXTURE, width: 256, height: 256 }} isStop selected={false} onPick={() => {}} />);

    expect(document.querySelector("canvas")?.style.width).toBe("");
  });

  it("should ask for its picture only once it comes near what shows of the list", async () => {
    const observers: Array<{ callback: IntersectionObserverCallback; disconnect: () => void }> = [];

    vi.stubGlobal("IntersectionObserver", class {
      public disconnect = vi.fn();

      public observe = vi.fn();

      public constructor(callback: IntersectionObserverCallback) {
        observers.push({ callback, disconnect: this.disconnect });
      }
    });

    render(<SpriteTile library="LD_BEAT" texture={TEXTURE} isStop selected={false} onPick={() => {}} />);

    expect(thumbnail).not.toHaveBeenCalled();

    observers[0]?.callback([{ isIntersecting: false } as IntersectionObserverEntry], {} as IntersectionObserver);

    expect(thumbnail).not.toHaveBeenCalled();

    observers[0]?.callback([{ isIntersecting: true } as IntersectionObserverEntry], {} as IntersectionObserver);

    await waitFor(() => expect(drawn()).toBe(1));

    expect(observers[0]?.disconnect).toHaveBeenCalled();
  });

  it("should say with a mark that the game has no picture for its texture, in a color made for the dark squares under it", async () => {
    thumbnail.mockResolvedValue(null);

    render(<SpriteTile library="LD_BEAT" texture={TEXTURE} isStop selected={false} onPick={() => {}} />);

    await waitFor(() => expect(document.querySelector("canvas")).toBeNull());

    expect(screen.getByRole("button").querySelector("svg")?.classList.contains("text-wire")).toBe(true);
  });
});
