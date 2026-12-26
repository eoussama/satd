import type { IToastRecording } from "../../test/toasts.ts";

import { undoLabel } from "@satd/history";
import { EAxis } from "@satd/snap";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { layGuides, readPlaces } from "../../test/guides.ts";
import { countSteps, fillDocument } from "../../test/menu.ts";
import { recordToasts } from "../../test/toasts.ts";
import { redoCommand } from "../commands/redo.command.ts";
import { undoCommand } from "../commands/undo.command.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { addGuide, changeGuide, clearGuides, deleteGuide, readSelectedGuide } from "./change.helper.ts";



/**
 * @description
 * Check if the guides show
 *
 * @returns True if they do, false while they are hidden
 */
function isShown(): boolean {
  return useViewStore.getState().options.guides;
}

describe("what is done with the guides", () => {
  it("should make one as one step, and select it in the place of the TextDraws", () => {
    fillDocument({ id: "a" });
    addGuide(EAxis.X, 320);

    expect(readPlaces()).toEqual(["x 320"]);
    expect(readSelectedGuide()).toMatchObject({ axis: EAxis.X, position: 320 });
    expect(useDocumentStore.getState().selection).toEqual([]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Add guide");
    expect(countSteps()).toBe(2);
  });

  it("should select the one that is there already in place of making another on it, which is no step", () => {
    layGuides([EAxis.X, 320], [EAxis.Y, 320]);
    addGuide(EAxis.X, 320);

    expect(readPlaces()).toEqual(["x 320", "y 320"]);
    expect(readSelectedGuide()?.id).toBe("x320");
    expect(countSteps()).toBe(1);
  });

  it("should move one as one step, and make no step of one that stays", () => {
    layGuides([EAxis.X, 320], [EAxis.Y, 100]);
    changeGuide("y100", 120);

    expect(readPlaces()).toEqual(["x 320", "y 120"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Move guide");

    changeGuide("y100", 120);

    expect(countSteps()).toBe(2);
  });

  it("should delete one, and all of them, as one step each, and leave the TextDraws as they are", () => {
    fillDocument({ id: "a" });
    layGuides([EAxis.X, 320], [EAxis.Y, 100], [EAxis.Y, 200]);
    deleteGuide("y100");

    expect(readPlaces()).toEqual(["x 320", "y 200"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Delete guide");

    clearGuides();

    expect(readPlaces()).toEqual([]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Remove all guides");
    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);
    expect(useDocumentStore.getState().selection).toEqual(["a"]);

    clearGuides();

    expect(countSteps()).toBe(4);
  });

  it("should show the guides as one is made while they are hidden", () => {
    useViewStore.getState().toggleOption(EViewOption.GUIDES);
    addGuide(EAxis.X, 320);

    expect(isShown()).toBe(true);
    expect(readSelectedGuide()).not.toBeNull();
  });
});

describe("an undo and a redo of what was done with the guides", () => {
  let recording: IToastRecording;

  beforeEach(() => {
    recording = recordToasts();
  });

  afterEach(() => recording.stop());

  it("should take back one thing at a time, in the order things were done in, TextDraws and guides alike", () => {
    layGuides([EAxis.X, 100]);
    fillDocument({ id: "a" });
    changeGuide("x100", 120);

    undoCommand.run();

    expect(readPlaces()).toEqual(["x 100"]);
    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(1);

    undoCommand.run();

    expect(readPlaces()).toEqual(["x 100"]);
    expect(useDocumentStore.getState().history.present.state.textdraws).toHaveLength(0);

    undoCommand.run();

    expect(readPlaces()).toEqual([]);
    expect(recording.toasts).toEqual([]);
  });

  it("should show guides that are hidden where they changed one, and say so", () => {
    addGuide(EAxis.X, 100);
    useViewStore.getState().toggleOption(EViewOption.GUIDES);
    undoCommand.run();

    expect(isShown()).toBe(true);
    expect(recording.toasts[0]?.description).toBe("The guides show again. The step that was undone changed one of them.");

    useViewStore.getState().toggleOption(EViewOption.GUIDES);
    redoCommand.run();

    expect(isShown()).toBe(true);
    expect(recording.toasts[1]?.description).toBe("The guides show again. The step that was redone changed one of them.");
  });

  it("should leave guides hidden where they changed something else", () => {
    layGuides([EAxis.X, 100]);
    fillDocument({ id: "a" });
    useViewStore.getState().toggleOption(EViewOption.GUIDES);
    undoCommand.run();
    redoCommand.run();

    expect(isShown()).toBe(false);
    expect(recording.toasts).toEqual([]);
  });
});
