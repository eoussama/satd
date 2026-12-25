import { undoLabel } from "@satd/history";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { createMoveDrag } from "./move-drag.helper.ts";



const FREE = { shift: false, alt: false, mod: true };

/**
 * @description
 * Read the name of each TextDraw of the store's document and where it is
 *
 * @returns The names and the positions, in the order of the document
 */
function places(): Array<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(({ name, position }) => `${name} ${position.x} ${position.y}`);
}

describe("a drag that moves", () => {
  // On a screen of 640 by 448 a canvas unit is a world unit.
  beforeEach(() => {
    useViewStore.getState().setScreen({ width: 640, height: 448 });
    addSprite("a", 100, 100);
    addSprite("b", 300, 150);
    useDocumentStore.getState().select(["a", "b"]);
  });

  it("should not begin where there is nothing to move: all of it is locked, or hidden", () => {
    useDocumentStore.getState().setLocked(["a"], true);
    useDocumentStore.getState().setHidden(["b"], true);

    expect(createMoveDrag({ x: 150, y: 150 }, "a")).toBeNull();
    expect(useDocumentStore.getState().history.gesture).toBeNull();
  });

  it("should move what is selected from where it was, however often it is told of", () => {
    const { length } = useDocumentStore.getState().history.past;
    const drag = createMoveDrag({ x: 150, y: 150 }, "a");

    drag?.move({ x: 250, y: 150 }, FREE);
    drag?.move({ x: 160, y: 155 }, FREE);

    expect(places()).toEqual(["a 110 105", "b 310 155"]);
    expect(useToolStore.getState().drag?.readout).toBe("X +10  Y +5");

    drag?.end();

    expect(undoLabel(useDocumentStore.getState().history)).toBe("Move");
    expect(useDocumentStore.getState().history.past).toHaveLength(length + 1);
    expect(useToolStore.getState().drag).toBeNull();
  });

  it("should turn into one that moves copies and back, with the same copies, and be called by what it ends as", () => {
    const drag = createMoveDrag({ x: 150, y: 150 }, "a");

    drag?.move({ x: 160, y: 150 }, { ...FREE, alt: true });

    const copied = useDocumentStore.getState().selection;

    expect(places()).toEqual(["a 100 100", "a2 110 100", "b 300 150", "b2 310 150"]);
    expect(drag?.cursor({ ...FREE, alt: true })).toBe("copy");

    drag?.move({ x: 160, y: 150 }, FREE);

    expect(places()).toEqual(["a 110 100", "b 310 150"]);
    expect(useDocumentStore.getState().selection).toEqual(["a", "b"]);

    drag?.move({ x: 170, y: 150 }, { ...FREE, alt: true });
    drag?.end();

    expect(useDocumentStore.getState().selection).toEqual(copied);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Duplicate");
  });

  it("should leave everything as it was when it is given up", () => {
    const { history } = useDocumentStore.getState();
    const drag = createMoveDrag({ x: 150, y: 150 }, "a");

    drag?.move({ x: 250, y: 150 }, { ...FREE, alt: true });
    drag?.cancel();

    expect(useDocumentStore.getState().history).toBe(history);
    expect(useDocumentStore.getState().selection).toEqual(["a", "b"]);
    expect(useToolStore.getState().drag).toBeNull();
  });
});
