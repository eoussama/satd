import { EScope } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useLayersStore } from "../../state/layers.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { ECommand } from "../enums/command.enum.ts";
import { getViewCenter } from "../view/camera.helper.ts";
import { findCommand, runCommand } from "./command.helper.ts";



/**
 * @description
 * Go from TextDraw to TextDraw, and read which one is selected after each step
 *
 * @param id - The command
 * @param times - How many steps
 * @returns The ids that were selected
 */
function walk(id: string, times: number): Array<ReadonlyArray<string>> {
  return Array.from({ length: times }, () => {
    runCommand(id);

    return useDocumentStore.getState().selection;
  });
}

describe("the commands that go from one TextDraw to another", () => {
  beforeEach(() => {
    addSprite("a", 0, 0);
    addSprite("b", 100, 0);
    addSprite("p", 200, 0);
    useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "p" ? { ...textdraw, scope: EScope.PLAYER } : textdraw) }));
    useDocumentStore.getState().select([]);
  });

  it("should go down the list of layers from its top, and start over after the last", () => {
    expect(walk(ECommand.SELECT_NEXT, 4)).toEqual([["p"], ["b"], ["a"], ["p"]]);
  });

  it("should go up the list from its bottom, and start over before the first", () => {
    expect(walk(ECommand.SELECT_PREVIOUS, 4)).toEqual([["a"], ["b"], ["p"], ["a"]]);
  });

  it("should go on from what was picked last of several, which the list of layers then counts from", () => {
    useDocumentStore.getState().select(["p", "b"]);

    expect(walk(ECommand.SELECT_NEXT, 1)).toEqual([["a"]]);
    expect(useLayersStore.getState().active).toBe("a");
  });

  it("should bring what is out of view into the middle of it at the same zoom, and leave the view alone for what shows", () => {
    useViewStore.getState().setScreen({ width: 640, height: 448 });
    useViewStore.setState({ stage: { x: 0, y: 0, width: 150, height: 150 }, camera: { x: 0, y: 0, zoom: 1 } });
    runCommand(ECommand.SELECT_PREVIOUS);

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
    expect(useViewStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });

    runCommand(ECommand.SELECT_PREVIOUS);
    expect(useViewStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });

    runCommand(ECommand.SELECT_PREVIOUS);

    const { camera, options, stage } = useViewStore.getState();
    const center = getViewCenter(stage, options);

    expect(useDocumentStore.getState().selection).toEqual(["p"]);
    expect(camera.zoom).toBe(1);
    expect([250 - camera.x, 50 - camera.y].map(Math.round)).toEqual([center.x, center.y].map(Math.round));
  });

  it("should pass over what is hidden and what is locked, as a click on the canvas does", () => {
    useDocumentStore.getState().setHidden(["b"], true);

    expect(walk(ECommand.SELECT_NEXT, 3)).toEqual([["p"], ["a"], ["p"]]);

    useDocumentStore.getState().setLocked(["a", "p"], true);

    expect(findCommand(ECommand.SELECT_NEXT)?.isAvailable()).toBe(false);
  });
});
