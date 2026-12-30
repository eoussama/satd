import type { ITextDraw } from "@satd/model";

import { createTextDraw, EFont } from "@satd/model";
import { EAxis } from "@satd/snap";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { editNest } from "../../test/groups.ts";
import { selectUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { describeCanvas } from "./describe.helper.ts";



/**
 * @description
 * Describe the canvas with some TextDraws on it
 *
 * @param textdraws - The TextDraws
 * @param selection - The ids of the selected ones
 * @returns The words
 */
function tell(textdraws: ReadonlyArray<ITextDraw>, selection: ReadonlyArray<string> = []): string {
  useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws }), null, selection);

  return describeCanvas(useDocumentStore.getState(), null, readScreenLayout());
}

describe("what is on the canvas, in words", () => {
  const logo = createTextDraw({ id: "Logo", name: "Logo", font: EFont.SPRITE, text: "hud:radardisc", position: { x: 10, y: 20 }, textSize: { x: 64, y: 32 } });
  const bar = createTextDraw({ id: "Bar", name: "Bar", font: EFont.SPRITE, text: "hud:bar", position: { x: 110, y: 20 }, textSize: { x: 10, y: 60 } });

  beforeEach(() => {
    useViewStore.getState().setScreen({ width: 1280, height: 896 });
  });

  it("should be the game's screen and how many TextDraws are on it", () => {
    expect(tell([])).toBe("The game's screen, 1280 × 896, with nothing on it.");
    expect(tell([logo])).toBe("The game's screen, 1280 × 896, with 1 TextDraw. Nothing is selected.");
  });

  it("should be the guide that is selected, in the place of a TextDraw, and speak of no other guide", () => {
    const guide = { id: "one", axis: EAxis.Y, position: 100 };

    tell([]);

    expect(describeCanvas(useDocumentStore.getState(), guide, readScreenLayout())).toBe("The game's screen, 1280 × 896, with nothing on it. Horizontal guide at 100 is selected.");

    tell([logo]);

    expect(describeCanvas(useDocumentStore.getState(), guide, readScreenLayout())).toBe("The game's screen, 1280 × 896, with 1 TextDraw. Horizontal guide at 100 is selected.");
  });

  it("should be what is selected, with where it is and how large", () => {
    expect(tell([logo, bar], ["Logo"])).toBe("The game's screen, 1280 × 896, with 2 TextDraws. Logo is selected: sprite, hud:radardisc, at 10, 20, 64 × 32.");
    expect(tell([logo, bar], ["Logo", "Bar"])).toBe("The game's screen, 1280 × 896, with 2 TextDraws. 2 are selected, 110 × 60 in all.");
  });

  it("should be the group that is selected as one, and count one among others as one", () => {
    editNest("a", { Card: ["b", "c"] });
    selectUnits([toGroupUnit("Card")]);

    expect(describeCanvas(useDocumentStore.getState(), null, readScreenLayout())).toBe("The game's screen, 1280 × 896, with 3 TextDraws. Card is selected: group of 2 TextDraws, 150 × 50 in all.");

    selectUnits([toGroupUnit("Card"), toTextDrawUnit("a")]);

    expect(describeCanvas(useDocumentStore.getState(), null, readScreenLayout())).toBe("The game's screen, 1280 × 896, with 3 TextDraws. 2 are selected, 250 × 50 in all.");
  });
});
