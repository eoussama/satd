import type { ITestStage } from "../../test/pointer.ts";

import { EAxis } from "@satd/snap";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { layGuides, readPlaces } from "../../test/guides.ts";
import { addSprite, key, mountStage } from "../../test/pointer.ts";
import { SECOND_CLICK_TIME } from "../consts/stage.const.ts";
import { EViewOption } from "../enums/view-option.enum.ts";



let stage: ITestStage;

/**
 * @description
 * Read which guide is selected
 *
 * @returns Its id, or null when none is
 */
function selected(): string | null {
  return useGuideStore.getState().selected;
}

// The stage looks at a screen of 640 by 448 from its corner at a zoom of 1: a canvas unit is a pixel.
beforeEach(() => {
  stage = mountStage();
});

afterEach(() => stage.dispose());

describe("a guide over a TextDraw", () => {
  it("should be what a press on its line takes where the TextDraw has room beside it, and not be in the way anywhere else", () => {
    addSprite("a", 100, 100);
    layGuides([EAxis.X, 150]);
    useDocumentStore.getState().select([]);
    stage.pointer("pointermove", 150, 150);

    expect(useGuideStore.getState().hovered).toBe("x150");
    expect(useHoverStore.getState().id).toBeNull();

    stage.click(156, 150);

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
  });

  it("should leave a selected TextDraw to be dragged by its middle", () => {
    addSprite("a", 100, 100);
    layGuides([EAxis.X, 150]);
    useDocumentStore.getState().select(["a"]);
    useViewStore.getState().toggleOption(EViewOption.SNAPPING);
    stage.drag([150, 150], [190, 150]);

    expect(readPlaces()).toEqual(["x 150"]);
    expect(useDocumentStore.getState().history.present.state.textdraws[0]?.position.x).toBe(140);
  });

  it("should leave one that is too small to be pressed beside it, at whatever zoom that is", () => {
    addSprite("a", 142, 142, 16, 16);
    layGuides([EAxis.X, 150]);
    useDocumentStore.getState().select([]);
    stage.click(150, 150);

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
    expect(selected()).toBeNull();

    useDocumentStore.getState().select([]);
    useViewStore.setState({ camera: { x: 0, y: 0, zoom: 4 } });
    stage.click(600, 600);

    expect(selected()).toBe("x150");
  });

  it("should leave one that other guides run over too near, and still be there to be taken beside it", () => {
    addSprite("a", 100, 100, 300, 300);
    layGuides(...Array.from({ length: 40 }, (_, index) => [EAxis.X, 100 + index * 8] as const));
    useDocumentStore.getState().select([]);

    for (let x = 110; x < 150; x++) {
      stage.click(x, 200, { time: x * 10_000 });

      expect(useDocumentStore.getState().selection).toEqual(["a"]);

      useDocumentStore.getState().select([]);
    }

    stage.click(140, 50);

    expect(selected()).toBe("x140");
  });

  it("should let a second click in the same place reach the TextDraw, and not one that comes much later or after a key", () => {
    addSprite("a", 100, 100);
    layGuides([EAxis.X, 150]);
    useDocumentStore.getState().select([]);
    stage.click(150, 150, { time: 1000 });
    stage.click(150, 150, { time: 1000 + SECOND_CLICK_TIME + 1 });

    expect(selected()).toBe("x150");

    key("keydown", "a");
    stage.click(150, 150, { time: 5000 });

    expect(selected()).toBe("x150");

    stage.click(150, 150, { time: 6000 });

    expect(useDocumentStore.getState().selection).toEqual(["a"]);
    expect(selected()).toBeNull();
  });

  it("should leave a click that adds to what is selected to the TextDraw", () => {
    addSprite("a", 100, 100);
    addSprite("b", 400, 100);
    layGuides([EAxis.X, 150]);
    useDocumentStore.getState().select(["b"]);
    stage.click(150, 150, { shiftKey: true });

    expect(useDocumentStore.getState().selection).toEqual(["b", "a"]);
  });

  it("should not stop a TextDraw that is dragged over it", () => {
    addSprite("a", 100, 100);
    layGuides([EAxis.X, 300]);
    stage.drag([120, 150], [420, 150]);

    expect(readPlaces()).toEqual(["x 300"]);
    expect(useDocumentStore.getState().history.present.state.textdraws[0]?.position.x).toBe(400);
  });
});
