import type { ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { createTextDraw } from "@satd/model";
import { EHandle } from "@satd/snap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { addSprite } from "../../test/pointer.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { createScaleDrag } from "./scale-drag.helper.ts";



const NONE = { shift: false, alt: false, mod: false };

/**
 * @description
 * Find a TextDraw of the store's document
 *
 * @param id - Its id
 * @returns The TextDraw
 */
function find(id: string): ITextDraw | undefined {
  return useDocumentStore.getState().history.present.state.textdraws.find(textdraw => textdraw.id === id);
}

describe("a drag that scales several", () => {
  // On a screen of 640 by 448 a canvas unit is a world unit, and at a zoom of 1 things catch from 6 of them.
  // The two that are selected are 200 by 100 together, from (100, 100).
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 640, height: 448 }, camera: { x: 0, y: 0, zoom: 1 }, stage: { x: 0, y: 0, width: 1000, height: 800 } });
    addSprite("a", 100, 100, 50, 100);
    addSprite("b", 200, 150, 100, 50);
    addSprite("c", 500, 300);
    useDocumentStore.getState().select(["a", "b"]);
  });

  it("should begin only where several have handles", () => {
    useDocumentStore.getState().select(["a"]);

    expect(createScaleDrag({ x: 150, y: 200 }, EHandle.BOTTOM_RIGHT)).toBeNull();

    useDocumentStore.getState().select(["a", "b"]);
    useDocumentStore.getState().setLocked(["b"], true);

    expect(createScaleDrag({ x: 150, y: 200 }, EHandle.BOTTOM_RIGHT)).toBeNull();
    expect(useDocumentStore.getState().history.gesture).toBeNull();
  });

  it("should scale places and sizes about the corner across", () => {
    createScaleDrag({ x: 300, y: 200 }, EHandle.BOTTOM_RIGHT)?.move({ x: 400, y: 250 }, NONE);

    expect(find("a")).toMatchObject({ position: { x: 100, y: 100 }, textSize: { x: 75, y: 150 } });
    expect(find("b")).toMatchObject({ position: { x: 250, y: 175 }, textSize: { x: 150, y: 75 } });
    expect(find("c")).toMatchObject({ position: { x: 500, y: 300 }, textSize: { x: 100, y: 100 } });
    expect(useToolStore.getState().drag?.readout).toBe("300 × 150");
  });

  it("should scale one axis with a handle on a side, and both with Shift held", () => {
    const drag = createScaleDrag({ x: 300, y: 150 }, EHandle.RIGHT);

    drag?.move({ x: 400, y: 170 }, NONE);

    expect(find("b")).toMatchObject({ position: { x: 250, y: 150 }, textSize: { x: 150, y: 50 } });

    drag?.move({ x: 400, y: 170 }, { ...NONE, shift: true });

    expect(find("b")).toMatchObject({ position: { x: 250, y: 150 }, textSize: { x: 150, y: 75 } });
    expect(find("a")).toMatchObject({ position: { x: 100, y: 75 }, textSize: { x: 75, y: 150 } });
  });

  it("should keep the middle with Alt held", () => {
    createScaleDrag({ x: 300, y: 150 }, EHandle.RIGHT)?.move({ x: 350, y: 150 }, { ...NONE, alt: true });

    expect(find("a")).toMatchObject({ position: { x: 50 }, textSize: { x: 75 } });
    expect(find("b")).toMatchObject({ position: { x: 200 }, textSize: { x: 150 } });
  });

  it("should catch on what is near, and not with Control or Command held", () => {
    const drag = createScaleDrag({ x: 300, y: 150 }, EHandle.RIGHT);

    drag?.move({ x: 497, y: 150 }, NONE);

    expect(find("b")?.position.x).toBe(300);
    expect(useToolStore.getState().drag?.guides?.lines.map(line => line.position)).toEqual([500]);

    drag?.move({ x: 497, y: 150 }, { ...NONE, mod: true });

    expect(useToolStore.getState().drag?.guides).toBeNull();
    expect(find("b")?.position.x).toBeCloseTo(298.5, 2);
  });

  it("should bring the edge that is dragged to the step of the settings", () => {
    const drag = createScaleDrag({ x: 300, y: 150 }, EHandle.RIGHT);

    drag?.move({ x: 340.4, y: 150 }, NONE);

    expect(useToolStore.getState().drag?.readout).toBe("240 × 100");

    useSettingsStore.getState().setCanvas({ round: false });
    drag?.move({ x: 340.4, y: 150 }, NONE);

    expect(useToolStore.getState().drag?.readout).toBe("240.4 × 100");
  });

  it("should bring the number behind the edge that is dragged to the step, and not where the pixels the game adds around a box are seen", () => {
    const box = createTextDraw({ id: "box", name: "box", text: "Hello", useBox: true, position: { x: 310, y: 120 }, letterSize: { x: 0.3, y: 1.2 }, textSize: { x: 400, y: 0 }, shadow: 0 });

    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, box), null, ["a", "box"]);
    useSettingsStore.getState().setCanvas({ roundStep: 5 });
    createScaleDrag({ x: 404, y: 150 }, EHandle.RIGHT)?.move({ x: 430.3, y: 150 }, { ...NONE, mod: true });

    expect(find("box")?.textSize.x).toBe(425);
  });

  it("should scale letters, take a hidden one along, and leave a locked one", () => {
    const text = createTextDraw({ id: "text", name: "text", text: "Hello", position: { x: 120, y: 120 }, letterSize: { x: 0.3, y: 1.2 }, shadow: 0 });

    addSprite("d", 100, 100, 20, 20);
    useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, text), null, ["a", "b", "c", "d", "text"]);
    useDocumentStore.getState().setHidden(["d"], true);
    useDocumentStore.getState().setLocked(["c"], true);
    createScaleDrag({ x: 300, y: 200 }, EHandle.BOTTOM_RIGHT)?.move({ x: 500, y: 300 }, NONE);

    expect(find("text")?.letterSize.x).toBeCloseTo(0.6, 3);
    expect(find("text")?.letterSize.y).toBeCloseTo(2.4, 3);
    expect(find("text")?.position.x).toBeCloseTo(140, 1);
    expect(find("d")?.textSize).toEqual({ x: 40, y: 40 });
    expect(find("c")?.textSize).toEqual({ x: 100, y: 100 });
  });

  it("should be one step once it ends, and none when it is given up or comes back, whatever the numbers are", () => {
    useDocumentStore.getState().change("Edit", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, position: { x: Math.fround(textdraw.position.x + 0.123456), y: textdraw.position.y } })) }));

    const { history } = useDocumentStore.getState();
    const start = { x: Math.fround(300.123456), y: 200 };
    const given = createScaleDrag(start, EHandle.BOTTOM_RIGHT);

    given?.move({ x: 330, y: 250 }, NONE);
    given?.cancel();

    expect(useDocumentStore.getState().history).toBe(history);

    const back = createScaleDrag(start, EHandle.BOTTOM_RIGHT);

    back?.move({ x: 330, y: 250 }, NONE);
    back?.move(start, NONE);
    back?.end();

    expect(useDocumentStore.getState().history.present.state).toBe(history.present.state);
    expect(useDocumentStore.getState().history.past).toHaveLength(history.past.length);

    const kept = createScaleDrag(start, EHandle.BOTTOM_RIGHT);

    kept?.move({ x: 330, y: 250 }, NONE);
    kept?.end();

    expect(undoLabel(useDocumentStore.getState().history)).toBe("Resize");
    expect(useDocumentStore.getState().history.past).toHaveLength(history.past.length + 1);
  });
});
