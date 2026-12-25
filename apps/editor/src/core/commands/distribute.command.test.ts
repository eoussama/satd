import { undoLabel } from "@satd/history";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { EAlignTarget } from "../enums/align-target.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { findCommand, runCommand } from "./command.helper.ts";



/**
 * @description
 * Read where the TextDraws of the store's document are
 *
 * @returns The x and the y of each, in the order of the document
 */
function places(): Array<ReadonlyArray<number>> {
  return useDocumentStore.getState().history.present.state.textdraws.map(({ position }) => [position.x, position.y]);
}

describe("the distribute commands", () => {
  beforeEach(() => {
    addSprite("a", 100, 100, 20, 20);
    addSprite("b", 130, 110, 20, 20);
    addSprite("c", 300, 300, 20, 20);
    useDocumentStore.getState().select(["a", "b", "c"]);
  });

  it("should spread what is selected from left to right, and from top to bottom, each as one step", () => {
    runCommand(ECommand.DISTRIBUTE_HORIZONTALLY);

    expect(places()).toEqual([[100, 100], [200, 110], [300, 300]]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Distribute horizontally");

    runCommand(ECommand.DISTRIBUTE_VERTICALLY);

    expect(places()).toEqual([[100, 100], [200, 200], [300, 300]]);
  });

  it("should spread over the whole screen when the settings say so", () => {
    useSettingsStore.getState().setCanvas({ alignTo: EAlignTarget.SCREEN });
    runCommand(ECommand.DISTRIBUTE_HORIZONTALLY);

    expect(places().map(([x]) => x)).toEqual([0, 310, 620]);
  });

  it("should take three among themselves, and two over the screen", () => {
    const distribute = findCommand(ECommand.DISTRIBUTE_HORIZONTALLY);

    expect(distribute?.isAvailable()).toBe(true);

    useDocumentStore.getState().select(["a", "b"]);

    expect(distribute?.isAvailable()).toBe(false);

    useSettingsStore.getState().setCanvas({ alignTo: EAlignTarget.SCREEN });

    expect(distribute?.isAvailable()).toBe(true);
  });
});
