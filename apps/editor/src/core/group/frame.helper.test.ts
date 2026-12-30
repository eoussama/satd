import type { ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { createDocument, createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { editNest } from "../../test/groups.ts";
import { changeFrame, getFrameNumbers, readFrame, setFrame } from "./frame.helper.ts";
import { selectUnits, toGroupUnit } from "./unit.helper.ts";



/**
 * @description
 * Read the numbers of the frame around what is selected
 *
 * @returns The numbers, or null when nothing is selected
 */
function numbers(): ReturnType<typeof getFrameNumbers> | null {
  const held = readFrame();

  return held === null ? null : getFrameNumbers(held);
}

/**
 * @description
 * Read where the TextDraws of the document are and how large, to three decimals
 *
 * @returns The x, the y, the width and the height of each
 */
function places(): Array<Array<number>> {
  return useDocumentStore.getState().history.present.state.textdraws.map(({ position, textSize }: ITextDraw) => [position.x, position.y, textSize.x, textSize.y].map(value => Number(value.toFixed(3))));
}

describe("the frame around a group", () => {
  // From 100 to 250 across and from 100 to 150 down, on any screen.
  beforeEach(() => {
    editNest("a", { Card: ["b", "c"] }, "d");
    selectUnits([toGroupUnit("Card")]);
  });

  it.each([{ width: 640, height: 448 }, { width: 1920, height: 1080 }, { width: 1366, height: 768 }])("should be told in canvas units, the same on a screen of %j", (screen) => {
    useViewStore.getState().setScreen(screen);

    expect(numbers()).toEqual({ x: 100, y: 100, width: 150, height: 50 });
  });

  it("should move all of the group with it, as one step", () => {
    changeFrame("Move", { x: 40.5 });

    expect(places()).toEqual([[0, 100, 50, 50], [40.5, 100, 50, 50], [140.5, 100, 50, 50], [300, 100, 50, 50]]);

    changeFrame("Move", { y: -12 });

    expect(places().slice(1, 3)).toEqual([[40.5, -12, 50, 50], [140.5, -12, 50, 50]]);
    expect(numbers()).toEqual({ x: 40.5, y: -12, width: 150, height: 50 });
    expect(useDocumentStore.getState().history.past).toHaveLength(2);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Move");
  });

  it("should scale all of the group with it, from where it starts", () => {
    changeFrame("Resize", { width: 300 });

    expect(places().slice(1, 3)).toEqual([[100, 100, 100, 50], [300, 100, 100, 50]]);

    changeFrame("Resize", { height: 25 });

    expect(places().slice(1, 3)).toEqual([[100, 100, 100, 25], [300, 100, 100, 25]]);
    expect(numbers()).toEqual({ x: 100, y: 100, width: 300, height: 25 });
  });

  it("should take both numbers at once", () => {
    changeFrame("Move", { x: 0, y: 0 });
    changeFrame("Resize", { width: 75, height: 100 });

    expect(places().slice(1, 3)).toEqual([[0, 0, 25, 100], [50, 0, 25, 100]]);
  });

  it("should change nothing for the numbers it has", () => {
    changeFrame("Move", { x: 100, y: 100 });
    changeFrame("Resize", { width: 150 });

    expect(useDocumentStore.getState().history.past).toHaveLength(0);
  });

  it("should be made of what shows, and leave alone what is locked, unless all of it is", () => {
    useDocumentStore.getState().setHidden(["c"], true);

    expect(numbers()).toEqual({ x: 100, y: 100, width: 50, height: 50 });

    changeFrame("Move", { x: 110 });

    // What is hidden goes along, as it does with a drag.
    expect(places().slice(1, 3)).toEqual([[110, 100, 50, 50], [210, 100, 50, 50]]);

    useDocumentStore.getState().setHidden(["c"], false);
    useDocumentStore.getState().setLocked(["b"], true);

    expect(numbers()).toEqual({ x: 210, y: 100, width: 50, height: 50 });

    changeFrame("Move", { x: 0 });

    expect(places().slice(1, 3)).toEqual([[110, 100, 50, 50], [0, 100, 50, 50]]);

    useDocumentStore.getState().setLocked(["c"], true);

    expect(numbers()).toEqual({ x: 0, y: 100, width: 160, height: 50 });
  });

  it("should give the same whichever numbers came before it, from the frame it was held at", () => {
    const held = readFrame()!;
    const { state } = useDocumentStore.getState().history.present;

    expect(setFrame(state, held, { width: 300 })).toEqual(setFrame(setFrame(state, held, { width: 17 }), held, { width: 300 }));
  });

  it("should scale letters with it", () => {
    const text = (id: string, x: number): ITextDraw => createTextDraw({ id, name: id, group: "g", text: "Hello", position: { x, y: 100 }, letterSize: { x: 0.5, y: 2 } });

    useDocumentStore.getState().open(createDocument({ name: "Text", groups: [{ id: "g", name: "Card", group: null }], textdraws: [text("a", 100), text("b", 200)] }));
    selectUnits([toGroupUnit("g")]);

    const { width } = numbers()!;

    changeFrame("Resize", { width: width * 2 });

    const [first] = useDocumentStore.getState().history.present.state.textdraws;

    expect(first?.letterSize.x).toBeCloseTo(1, 1);
    expect(numbers()?.width).toBeCloseTo(width * 2, 0);
  });

  it("should be nothing when nothing is selected", () => {
    selectUnits([]);

    expect(readFrame()).toBeNull();

    changeFrame("Move", { x: 0 });

    expect(useDocumentStore.getState().history.past).toHaveLength(0);
  });
});
