import type { ICatalogModel } from "@satd/catalog";

import { EModelGroup, SKINS } from "@satd/catalog";
import { fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { MODEL_ROW_HEIGHTS } from "../../../core/consts/shelf.const.ts";
import { MIXED } from "../../../core/properties/mixed.helper.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { TEST_REPORT } from "../../../test/report.ts";
import ModelGrid from "./ModelGrid.tsx";



vi.mock("../../../core/model/portrait.helper.ts", () => ({ watchPortrait: vi.fn(() => () => {}) }));

const MANY = Array.from({ length: 14_000 }, (_, index): ICatalogModel => ({ id: 1000 + index, name: `object${index}`, modelName: `object${index}`, aliases: [], group: EModelGroup.OBJECT }));

/**
 * @description
 * Read which tile the Tab key stops at
 *
 * @returns The names of the tiles it does
 */
function stops(): Array<string | null> {
  return screen.getAllByRole("button").filter(tile => tile.tabIndex === 0).map(tile => tile.getAttribute("aria-label"));
}

describe("the grid of models", () => {
  beforeEach(() => {
    // Three tiles fit in a row, and three rows in view.
    vi.spyOn(HTMLElement.prototype, "clientWidth", "get").mockReturnValue(290);
    vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(130);
  });

  it("should render the tiles in view and a few beyond, however many models there are", () => {
    render(<ModelGrid title="Map objects" models={MANY} value={7} onPick={() => {}} />);

    const tiles = screen.getAllByRole("button");

    expect(tiles.length).toBeLessThan(30);
    expect(tiles[0]?.getAttribute("aria-label")).toBe("object0 1000");
    expect(screen.getByRole("group", { name: "Map objects" }).firstElementChild?.getAttribute("style")).toContain(`${Math.ceil(14_000 / 3) * MODEL_ROW_HEIGHTS.names}px`);
  });

  it("should be tall enough for the pictures once the user's game is known", () => {
    useGameStore.getState().take(TEST_REPORT);

    const { container } = render(<ModelGrid title="Skins" models={SKINS} value={MIXED} onPick={() => {}} />);

    expect(container.querySelector("canvas")).not.toBeNull();
    expect(screen.getByRole("group").firstElementChild?.getAttribute("style")).toContain(`${Math.ceil(SKINS.length / 3) * MODEL_ROW_HEIGHTS.pictures}px`);
  });

  it("should open with the model that is set in view, which is where the Tab key stops", () => {
    render(<ModelGrid title="Map objects" models={MANY} value={7000} onPick={() => {}} />);

    fireEvent.scroll(screen.getByRole("group"));

    expect(screen.getByRole("group").scrollTop).toBeGreaterThan(1000);
    expect(screen.getByRole("button", { name: "object6000 7000" }).getAttribute("aria-pressed")).toBe("true");
    expect(stops()).toEqual(["object6000 7000"]);
  });

  it("should have the Tab key stop at the first of other models, as after a letter more of a search, wherever it stopped among those before", () => {
    const { rerender } = render(<ModelGrid title="Skins" models={MANY.slice(0, 9)} value={1004} onPick={() => {}} />);

    expect(stops()).toEqual(["object4 1004"]);

    rerender(<ModelGrid title="Skins" models={MANY.slice(5, 14)} value={1004} onPick={() => {}} />);
    expect(stops()).toEqual(["object5 1005"]);

    fireEvent.keyDown(screen.getByRole("group"), { key: "ArrowRight" });
    expect(stops()).toEqual(["object6 1006"]);
  });

  it("should go from tile to tile with the arrow keys, by rows too, and to the ends", () => {
    render(<ModelGrid title="Map objects" models={MANY} value={MIXED} onPick={() => {}} />);

    const grid = screen.getByRole("group");
    const press = (key: string): string | null => {
      fireEvent.keyDown(grid, { key });
      fireEvent.scroll(grid);

      return document.activeElement?.getAttribute("aria-label") ?? null;
    };

    expect(["ArrowRight", "ArrowDown", "ArrowLeft", "ArrowUp"].map(press)).toEqual(["object1 1001", "object4 1004", "object3 1003", "object0 1000"]);
    expect(press("End")).toBe("object13999 14999");
    expect(press("Home")).toBe("object0 1000");
  });

  it("should pick the model of the tile that is clicked", () => {
    const onPick = vi.fn();

    render(<ModelGrid title="Map objects" models={MANY} value={MIXED} onPick={onPick} />);
    fireEvent.click(screen.getByRole("button", { name: "object2 1002" }));

    expect(onPick).toHaveBeenCalledExactlyOnceWith(1002);
  });
});
