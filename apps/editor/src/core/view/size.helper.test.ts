import { createTextDraw, EFont } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { describeSize } from "./size.helper.ts";



const ICON = createTextDraw({ id: "icon", name: "Icon", font: EFont.SPRITE, position: { x: 10, y: 20 }, textSize: { x: 64, y: 32 } });
const OTHER = createTextDraw({ id: "other", name: "Other", font: EFont.SPRITE, position: { x: 110, y: 20 }, textSize: { x: 10, y: 60 } });

describe("how large what is selected is", () => {
  it("should be told in canvas units and in pixels of the screen, for one and for the rectangle around several", () => {
    useViewStore.getState().setScreen({ width: 1280, height: 896 });
    useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [ICON, OTHER] }));

    expect(describeSize([ICON], readScreenLayout())).toEqual({ units: "64 × 32", pixels: "128 × 64 px" });
    expect(describeSize([ICON, OTHER], readScreenLayout())).toEqual({ units: "110 × 60", pixels: "220 × 120 px" });
    expect(describeSize([], readScreenLayout())).toBeNull();
  });
});
