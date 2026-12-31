import { beforeAll, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useRepeatStore } from "../../state/repeat.state.ts";
import { editNest } from "../../test/groups.ts";
import { REPEAT_PART } from "../consts/part.const.ts";
import { cancelGrid } from "../repeat/session.helper.ts";
import { repeatInGridCommand } from "./repeat-in-grid.command.ts";



describe("the command that repeats in a grid", () => {
  beforeAll(async () => {
    await REPEAT_PART.load();
  });

  it("should be there while something that shows is selected, locked or not", () => {
    editNest("a", "b");
    expect(repeatInGridCommand.isAvailable()).toBe(false);

    useDocumentStore.getState().select(["a", "b"]);
    useDocumentStore.getState().setLocked(["a"], true);
    useDocumentStore.getState().setHidden(["b"], true);
    expect(repeatInGridCommand.isAvailable()).toBe(true);

    useDocumentStore.getState().setHidden(["a"], true);
    expect(repeatInGridCommand.isAvailable()).toBe(false);
  });

  it("should begin to repeat what is selected, also where what does so arrives only then", async () => {
    editNest("a");
    useDocumentStore.getState().select(["a"]);
    repeatInGridCommand.run();
    expect(useRepeatStore.getState().repeated?.ids).toEqual(["a"]);

    cancelGrid();

    const get = vi.spyOn(REPEAT_PART, "get").mockReturnValueOnce(null);

    repeatInGridCommand.run();
    expect(useRepeatStore.getState().repeated).toBeNull();
    await vi.waitFor(() => expect(useRepeatStore.getState().repeated).not.toBeNull());
    get.mockRestore();
    cancelGrid();
  });

  it("should have the shortcut of Duplicate with Shift, and leave it to a field", () => {
    expect([repeatInGridCommand.shortcuts, repeatInGridCommand.whileTyping, repeatInGridCommand.repeats]).toEqual([["mod+shift+d"], false, false]);
  });
});
