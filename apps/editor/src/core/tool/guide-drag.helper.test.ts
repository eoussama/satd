import type { ITestStage } from "../../test/pointer.ts";

import { undoLabel } from "@satd/history";
import { createDocument } from "@satd/model";
import { EAxis, ESnapSource } from "@satd/snap";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { layGuides, readPlaces } from "../../test/guides.ts";
import { countSteps } from "../../test/menu.ts";
import { addSprite, key, mountStage } from "../../test/pointer.ts";
import { GUIDE_REACH, GUIDE_TOUCH_REACH } from "../consts/guide.const.ts";
import { SECOND_CLICK_TIME } from "../consts/stage.const.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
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

/**
 * @description
 * Read the cursor of the stage
 *
 * @returns The cursor, as CSS names it
 */
function cursor(): string {
  return stage.container.style.cursor;
}

// The stage looks at a screen of 640 by 448 from its corner at a zoom of 1: a canvas unit is a pixel. The rulers lie over the first 20 of them.
beforeEach(() => {
  stage = mountStage();
  useViewStore.getState().toggleOption(EViewOption.RULERS);
});

afterEach(() => stage.dispose());

describe("a drag out of a ruler", () => {
  it("should make a level guide out of the one at the top, and an upright one out of the one at the left, each as one step", () => {
    stage.drag([300, 8], [310, 150]);

    expect(readPlaces()).toEqual(["y 150"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Add guide");

    stage.drag([8, 300], [200, 310]);

    expect(readPlaces()).toEqual(["y 150", "x 200"]);
    expect(countSteps()).toBe(2);
    expect(useGuideStore.getState()).toMatchObject({ moved: null });
    expect(useToolStore.getState()).toMatchObject({ drag: null, held: null });
  });

  it("should show the guide as it goes, and leave the document alone until it is let go of", () => {
    const { history } = useDocumentStore.getState();

    stage.pointer("pointerdown", 300, 8);
    stage.pointer("pointermove", 310, 150);

    expect(useGuideStore.getState().moved).toEqual({ id: null, axis: EAxis.Y, position: 150, isLost: false, pointer: { x: 310, y: 150 } });
    expect(useDocumentStore.getState().history).toBe(history);
    expect(cursor()).toBe("ns-resize");
  });

  it("should make none where it is let go of over the ruler again, or off the canvas", () => {
    for (const end of [[310, 12], [310, -40], [1200, 300], [310, 900]] as const) {
      stage.drag([300, 8], end);
    }

    expect(readPlaces()).toEqual([]);
    expect(countSteps()).toBe(0);
  });

  it("should make none of a click, or out of the corner where the rulers meet", () => {
    stage.click(300, 8);
    stage.drag([5, 5], [200, 200]);

    expect(readPlaces()).toEqual([]);
  });

  it("should be given up on Escape, with what was selected as it was", () => {
    addSprite("a", 100, 100);
    useDocumentStore.getState().select(["a"]);
    stage.pointer("pointerdown", 300, 8);
    stage.pointer("pointermove", 310, 150);
    key("keydown", "Escape");
    stage.pointer("pointerup", 310, 150);

    expect(readPlaces()).toEqual([]);
    expect(useDocumentStore.getState().selection).toEqual(["a"]);
    expect(useGuideStore.getState().moved).toBeNull();
  });

  it("should do so whatever tool is taken up, which stays so", () => {
    useToolStore.getState().take(ETextDrawKind.BOX);
    stage.drag([300, 8], [310, 150]);

    expect(readPlaces()).toEqual(["y 150"]);
    expect(useToolStore.getState().tool).toBe(ETextDrawKind.BOX);
    expect(useDocumentStore.getState().history.present.state.textdraws).toEqual([]);
  });

  it("should leave the ruler to the hand, which pans there too", () => {
    useViewStore.getState().toggleHand();
    stage.drag([300, 8], [310, 150]);

    expect(readPlaces()).toEqual([]);
  });

  it("should catch on whole units, on the screen and on TextDraws, and on nothing with Control held or with snapping off", () => {
    addSprite("a", 100.4, 100);
    stage.pointer("pointerdown", 8, 300);
    stage.pointer("pointermove", 98, 300);

    expect(useGuideStore.getState().moved?.position).toBe(100.4);
    expect(useToolStore.getState().drag?.guides?.lines).toMatchObject([{ source: ESnapSource.RECT, id: "a" }]);

    stage.pointer("pointermove", 317, 300);

    expect(useGuideStore.getState().moved?.position).toBe(320);

    stage.pointer("pointermove", 260.3, 300);

    expect(useGuideStore.getState().moved?.position).toBe(260);

    stage.pointer("pointermove", 260.3, 300, { ctrlKey: true });

    expect(useGuideStore.getState().moved?.position).toBe(260);

    stage.pointer("pointermove", 317, 300, { ctrlKey: true });

    expect(useGuideStore.getState().moved?.position).toBe(317);

    useViewStore.getState().toggleOption(EViewOption.SNAPPING);
    stage.pointer("pointermove", 98, 300);

    expect(useGuideStore.getState().moved?.position).toBe(98);
  });

  it("should catch on no other guide", () => {
    layGuides([EAxis.X, 200.4]);
    stage.drag([8, 300], [201, 310]);

    expect(readPlaces()).toEqual(["x 200.4", "x 201"]);
  });

  it("should say with the cursor that a ruler can be dragged out of, and not in the corner", () => {
    stage.pointer("pointermove", 300, 8);

    expect(cursor()).toBe("ns-resize");

    stage.pointer("pointermove", 8, 300);

    expect(cursor()).toBe("ew-resize");

    stage.pointer("pointermove", 5, 5);

    expect(cursor()).toBe("");
  });

  it("should be made by a finger and by a pen, a finger from a little past the ruler as well", () => {
    stage.drag([300, 8], [310, 150], { pointerType: "pen" });
    stage.drag([300, 25], [310, 160], { pointerType: "touch", pointerId: 5 });

    expect(readPlaces()).toEqual(["y 150", "y 160"]);
  });

  it("should leave a TextDraw at the edge of the ruler to the finger that is on it", () => {
    addSprite("a", 280, 20);
    stage.drag([300, 25], [310, 160], { pointerType: "touch", pointerId: 5 });

    expect(readPlaces()).toEqual([]);
    expect(useDocumentStore.getState().selection).toEqual(["a"]);
  });

  it("should make none in another project that was opened in the middle of it", () => {
    stage.pointer("pointerdown", 300, 8);
    stage.pointer("pointermove", 310, 150);
    useProjectStore.getState().open("other");
    useDocumentStore.getState().open(createDocument({ name: "Other" }));
    stage.pointer("pointermove", 310, 160);

    expect(useGuideStore.getState().moved).toBeNull();

    stage.pointer("pointerup", 310, 160);

    expect(readPlaces()).toEqual([]);
    expect(countSteps()).toBe(0);
  });

  it("should be given up as a second finger goes down", () => {
    stage.pointer("pointerdown", 300, 8, { pointerType: "touch", pointerId: 5 });
    stage.pointer("pointermove", 310, 150, { pointerType: "touch", pointerId: 5 });
    stage.pointer("pointerdown", 500, 300, { pointerType: "touch", pointerId: 6 });
    stage.pointer("pointerup", 310, 150, { pointerType: "touch", pointerId: 5 });

    expect(readPlaces()).toEqual([]);
    expect(useGuideStore.getState().moved).toBeNull();
  });
});

describe("a guide under the pointer", () => {
  beforeEach(() => layGuides([EAxis.X, 200], [EAxis.Y, 300]));

  it("should be told of by the cursor and the store, on its line and beside it", () => {
    stage.pointer("pointermove", 200 + GUIDE_REACH, 100);

    expect(useGuideStore.getState().hovered).toBe("x200");
    expect(cursor()).toBe("ew-resize");

    stage.pointer("pointermove", 100, 300);

    expect(useGuideStore.getState().hovered).toBe("y300");
    expect(cursor()).toBe("ns-resize");

    stage.pointer("pointermove", 200 + GUIDE_REACH + 1, 100);

    expect(useGuideStore.getState().hovered).toBeNull();
    expect(cursor()).toBe("");
  });

  it("should not be there while the guides are hidden, a tool is taken up or the hand is on", () => {
    stage.pointer("pointermove", 200, 100);
    useToolStore.getState().take(ETextDrawKind.BOX);

    expect(useGuideStore.getState().hovered).toBeNull();

    useToolStore.getState().take(null);
    useViewStore.getState().toggleHand();

    expect(useGuideStore.getState().hovered).toBeNull();

    useViewStore.getState().toggleHand();
    useViewStore.getState().toggleOption(EViewOption.GUIDES);

    expect(useGuideStore.getState().hovered).toBeNull();

    stage.click(200, 100);

    expect(selected()).toBeNull();
  });

  it("should be forgotten once the pointer leaves the stage", () => {
    stage.pointer("pointermove", 200, 100);
    stage.pointer("pointerleave", 200, 100);

    expect(useCursorStore.getState().position).toBeNull();
    expect(useGuideStore.getState().hovered).toBeNull();
  });

  it("should be selected by a click, which is no step, and let go of by one on nothing", () => {
    stage.click(200, 100);

    expect(selected()).toBe("x200");

    stage.click(500, 100);

    expect(selected()).toBeNull();
    expect(countSteps()).toBe(1);
  });

  it("should be moved by a drag, as one step", () => {
    stage.drag([200, 100], [260, 140]);

    expect(readPlaces()).toEqual(["x 260", "y 300"]);
    expect(selected()).toBe("x200");
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Move guide");
    expect(countSteps()).toBe(2);
  });

  it("should be deleted by a drag onto its ruler, and stay where it is on the other", () => {
    stage.drag([200, 100], [8, 140]);

    expect(readPlaces()).toEqual(["y 300"]);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Delete guide");

    stage.drag([100, 300], [8, 320]);

    expect(readPlaces()).toEqual(["y 320"]);
  });

  it("should be deleted by a drag off the canvas", () => {
    stage.drag([200, 100], [1100, 140]);

    expect(readPlaces()).toEqual(["y 300"]);
  });

  it("should leave the canvas where it is as it is held at the edge, where a TextDraw pans it", async () => {
    const { camera } = useViewStore.getState();

    stage.pointer("pointerdown", 200, 100);
    stage.pointer("pointermove", 500, 100);
    stage.pointer("pointermove", 998, 100);
    await new Promise(resolve => setTimeout(resolve, 60));

    expect(useViewStore.getState().camera).toBe(camera);

    stage.pointer("pointerup", 998, 100);

    expect(readPlaces()).toEqual(["x 998", "y 300"]);
  });

  it("should be no step where it is let go of right where it was", () => {
    stage.pointer("pointerdown", 200, 100);
    stage.pointer("pointermove", 260, 100);
    stage.pointer("pointermove", 200, 100);
    stage.pointer("pointerup", 200, 100);

    expect(readPlaces()).toEqual(["x 200", "y 300"]);
    expect(countSteps()).toBe(1);
  });

  it("should be back where it was on Escape, with what was selected before the press", () => {
    addSprite("a", 400, 100);
    useDocumentStore.getState().select(["a"]);
    stage.pointer("pointerdown", 200, 100);
    stage.pointer("pointermove", 260, 100);
    key("keydown", "Escape");

    expect(readPlaces()).toEqual(["x 200", "y 300"]);
    expect(useDocumentStore.getState().selection).toEqual(["a"]);

    stage.pointer("pointerup", 260, 100);
    useGuideStore.getState().select("y300");
    stage.pointer("pointerdown", 200, 100);
    stage.pointer("pointermove", 260, 100);
    key("keydown", "Escape");

    expect(selected()).toBe("y300");
  });

  it("should have its number typed after a double click", () => {
    stage.click(200, 100, { time: 1000 });
    stage.click(200, 100, { time: 1200, detail: 2 });

    expect(usePropertiesStore.getState().asked).toBe(EAsk.GUIDE);
    expect(selected()).toBe("x200");
  });

  it("should be taken from further away by a finger, and moved by it and by a pen", () => {
    stage.drag([200 + GUIDE_TOUCH_REACH, 100], [230 + GUIDE_TOUCH_REACH, 140], { pointerType: "touch", pointerId: 5 });

    expect(readPlaces()).toEqual(["x 230", "y 300"]);

    stage.drag([230, 100], [240, 140], { pointerType: "pen" });

    expect(readPlaces()).toEqual(["x 240", "y 300"]);
  });

  it("should go as far as the pointer does, wherever beside its line it was taken", () => {
    stage.drag([200 - GUIDE_REACH, 100], [250 - GUIDE_REACH, 140]);

    expect(readPlaces()).toEqual(["x 250", "y 300"]);
  });

  it("should stay right where it is as it is dragged along itself, and be no step", () => {
    layGuides([EAxis.X, 200.4]);

    const steps = countSteps();

    stage.drag([200 + GUIDE_REACH, 100], [201 + GUIDE_REACH, 400]);

    expect(readPlaces()).toEqual(["x 200.4"]);
    expect(countSteps()).toBe(steps);
  });

  it("should still go a little way once the pointer has gone further and come back", () => {
    stage.pointer("pointerdown", 200, 100);
    stage.pointer("pointermove", 220, 100);
    stage.pointer("pointermove", 201, 100);
    stage.pointer("pointerup", 201, 100);

    expect(readPlaces()).toEqual(["x 201", "y 300"]);
  });
});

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
