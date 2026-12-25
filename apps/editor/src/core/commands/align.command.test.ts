import type { TCommand } from "../enums/command.enum.ts";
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

describe("the align commands", () => {
  beforeEach(() => {
    addSprite("a", 100, 100, 40, 40);
    addSprite("b", 200, 180, 60, 20);
    addSprite("c", 400, 300, 10, 10);
    useDocumentStore.getState().select(["a", "b"]);
  });

  it.each<readonly [TCommand, ReadonlyArray<ReadonlyArray<number>>]>([
    [ECommand.ALIGN_LEFT, [[100, 100], [100, 180]]],
    [ECommand.ALIGN_CENTER, [[160, 100], [150, 180]]],
    [ECommand.ALIGN_RIGHT, [[220, 100], [200, 180]]],
    [ECommand.ALIGN_TOP, [[100, 100], [200, 100]]],
    [ECommand.ALIGN_MIDDLE, [[100, 130], [200, 140]]],
    [ECommand.ALIGN_BOTTOM, [[100, 160], [200, 180]]],
  ])("should align what is selected with %s, as one step", (command, expected) => {
    const { length } = useDocumentStore.getState().history.past;

    runCommand(command);

    expect(places()).toEqual([...expected, [400, 300]]);
    expect(useDocumentStore.getState().history.past).toHaveLength(length + 1);
    expect(undoLabel(useDocumentStore.getState().history)).toBe(findCommand(command)?.title);
  });

  it("should align to the screen when the settings say so, and one alone whatever they say", () => {
    useSettingsStore.getState().setCanvas({ alignTo: EAlignTarget.SCREEN });
    runCommand(ECommand.ALIGN_RIGHT);

    expect(places().map(([x]) => x)).toEqual([600, 580, 400]);

    useSettingsStore.getState().setCanvas({ alignTo: EAlignTarget.SELECTION });
    useDocumentStore.getState().select(["c"]);
    runCommand(ECommand.ALIGN_LEFT);

    expect(places().map(([x]) => x)).toEqual([600, 580, 0]);
  });

  it("should neither move nor count what is locked or hidden", () => {
    useDocumentStore.getState().select(["a", "b", "c"]);
    useDocumentStore.getState().setLocked(["a"], true);
    runCommand(ECommand.ALIGN_LEFT);

    expect(places().map(([x]) => x)).toEqual([100, 200, 200]);

    useDocumentStore.getState().undo();
    useDocumentStore.getState().setLocked(["a"], false);
    useDocumentStore.getState().setHidden(["a"], true);
    runCommand(ECommand.ALIGN_LEFT);

    expect(places().map(([x]) => x)).toEqual([100, 200, 200]);
  });

  it("should be available while something is selected that shows and is not locked", () => {
    const align = findCommand(ECommand.ALIGN_LEFT);

    expect(align?.isAvailable()).toBe(true);

    useDocumentStore.getState().setLocked(["a", "b"], true);

    expect(align?.isAvailable()).toBe(false);

    useDocumentStore.getState().select([]);

    expect(align?.isAvailable()).toBe(false);
  });
});
