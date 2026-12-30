import { EPlatform } from "@satd/keymap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { editNest, toNest } from "../../test/groups.ts";
import { KEYMAP } from "../consts/keymap.const.ts";
import { ECommand } from "../enums/command.enum.ts";
import { getSelectedUnits, selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { findCommand } from "./command.helper.ts";
import { runKeyPress } from "./shortcut.helper.ts";



/**
 * @description
 * Press a key, as on the canvas
 *
 * @param key - The key
 * @param init - The keys held with it
 */
function press(key: string, init: KeyboardEventInit = {}): void {
  runKeyPress(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true, ...init }), KEYMAP, EPlatform.OTHER);
}

describe("the commands that group", () => {
  beforeEach(() => {
    editNest("a", "b", { Card: ["c", { Buttons: ["d"] }] });
  });

  it("should be there when something is selected, and Ungroup when a group is", () => {
    const isAvailable = (): Array<boolean | undefined> => [ECommand.GROUP, ECommand.UNGROUP, ECommand.SELECT_INSIDE, ECommand.SELECT_AROUND].map(id => findCommand(id)?.isAvailable());

    expect(isAvailable()).toEqual([false, false, false, false]);

    selectUnits([toTextDrawUnit("a")]);

    expect(isAvailable()).toEqual([true, false, false, false]);

    selectUnits([toGroupUnit("Buttons")]);

    expect(isAvailable()).toEqual([true, true, true, true]);
  });

  it("should group with Control and G, and take apart with Shift too", () => {
    selectUnits([toTextDrawUnit("a"), toTextDrawUnit("b")]);
    press("g", { ctrlKey: true });

    expect(toNest()).toEqual([{ "Group 1": ["a", "b"] }, { Card: ["c", { Buttons: ["d"] }] }]);

    press("G", { ctrlKey: true, shiftKey: true });

    expect(toNest()).toEqual(["a", "b", { Card: ["c", { Buttons: ["d"] }] }]);
  });

  it("should go into a group with Enter, and out with Shift and Enter or Escape, which selects nothing only outside of every group", () => {
    selectUnits([toGroupUnit("Card")]);
    press("Enter");

    expect(getSelectedUnits()).toEqual([toTextDrawUnit("c"), toGroupUnit("Buttons")]);

    selectUnits([toTextDrawUnit("d")]);
    press("Enter", { shiftKey: true });

    expect(getSelectedUnits()).toEqual([toGroupUnit("Buttons")]);

    press("Escape");

    expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);

    press("Escape");

    expect(getSelectedUnits()).toEqual([]);
    expect(useDocumentStore.getState().history.past).toHaveLength(0);
  });
});
