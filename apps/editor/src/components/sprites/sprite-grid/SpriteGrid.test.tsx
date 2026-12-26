import type { ILibraryTexture } from "@satd/game";

import { fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import SpriteGrid from "./SpriteGrid.tsx";



vi.mock("../../../hooks/thumbnail.hook.ts", () => ({ useThumbnail: () => [() => {}, false] }));

const SPRITES = ["a", "b", "c", "d", "e"].map((name): readonly [string, ILibraryTexture] => ["hud", { name, width: 16, height: 16, hasAlpha: true }]);

/**
 * @description
 * Press a key on the tile that has the focus, and read which has it then
 *
 * @param key - The key
 * @returns What the tile with the focus is called
 */
function press(key: string): string | null | undefined {
  fireEvent.keyDown(document.activeElement!, { key });

  return document.activeElement?.getAttribute("aria-label");
}

describe("the grid of sprites", () => {
  beforeEach(() => {
    // Two tiles to a row, each 100 pixels tall.
    vi.spyOn(HTMLElement.prototype, "offsetTop", "get").mockImplementation(function (this: HTMLElement) {
      return Math.floor([...this.parentElement?.children ?? []].indexOf(this) / 2) * 100;
    });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("should be one stop of the Tab key, at the texture that is set, or else at the first", () => {
    const stops = (): Array<string | null> => screen.getAllByRole("button").filter(tile => tile.tabIndex === 0).map(tile => tile.getAttribute("aria-label"));
    const { rerender } = render(<SpriteGrid title="hud" sprites={SPRITES} text="HUD:c" onPick={() => {}} />);

    expect(screen.getByRole("group", { name: "hud" })).toBeDefined();
    expect(stops()).toEqual(["hud:c 16 × 16"]);

    rerender(<SpriteGrid title="hud" sprites={SPRITES} text="_" onPick={() => {}} />);
    expect(stops()).toEqual(["hud:a 16 × 16"]);
  });

  it("should be gone through with the arrow keys, by one tile and by a row, and to its ends", () => {
    render(<SpriteGrid title="hud" sprites={SPRITES} text="_" onPick={() => {}} />);
    screen.getByRole("button", { name: "hud:a 16 × 16" }).focus();

    expect(["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp", "ArrowUp", "End", "ArrowRight", "Home"].map(press)).toEqual(["b", "d", "c", "a", "a", "e", "e", "a"].map(name => `hud:${name} 16 × 16`));
  });

  it("should hand over the text of the texture that is picked", () => {
    const onPick = vi.fn();

    render(<SpriteGrid title="hud" sprites={SPRITES} text="_" onPick={onPick} />);
    fireEvent.click(screen.getByRole("button", { name: "hud:b 16 × 16" }));

    expect(onPick.mock.calls).toEqual([["hud:b"]]);
  });
});
