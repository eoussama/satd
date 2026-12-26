import { afterEach, describe, expect, it, vi } from "vitest";

import { usePlayStore } from "../../state/play.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { listOwnItems } from "./root.helper.ts";



/**
 * @description
 * Find a row of the menu
 *
 * @param id - The id of the row
 * @returns The row
 */
function row(id: string): ReturnType<typeof listOwnItems>[number] {
  const found = listOwnItems().find(item => item.id === id);

  if (found === undefined) {
    throw new Error(`The menu has no row called ${id}`);
  }

  return found;
}

describe("the preview in the command menu", () => {
  afterEach(() => void vi.unstubAllGlobals());

  it("should switch the selecting and the rectangles that react", () => {
    expect([row("view:selecting").active, row("view:click-areas").active]).toEqual([true, false]);

    row("view:selecting").run?.();
    row("view:click-areas").run?.();

    expect(usePlayStore.getState()).toMatchObject({ isSelecting: false, showsAreas: true });
    expect([row("view:selecting").active, row("view:click-areas").active]).toEqual([false, true]);
  });

  it("should set the hover color of the project by what is typed", () => {
    const [found] = row("view:hover-color").open?.().list("#FF0000").sections.flatMap(section => section.rows) ?? [];

    found?.run?.();

    expect(useViewStore.getState().hoverColor).toBe(0xFF0000FF);
    expect(row("view:hover-color").value).toBe("0xFF0000FF");
  });

  it("should copy the line that starts the selection, with that color", () => {
    const writeText = vi.fn(async () => Promise.resolve());

    vi.stubGlobal("navigator", { ...navigator, clipboard: { writeText } });
    useViewStore.getState().setHoverColor(0x00FF0080);
    row("view:copy-select").run?.();

    expect(writeText).toHaveBeenCalledWith("SelectTextDraw(playerid, 0x00FF0080);");
  });
});
