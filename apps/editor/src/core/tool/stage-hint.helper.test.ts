import { describe, expect, it } from "vitest";

import { EStageTool } from "../enums/stage-tool.enum.ts";
import { describeStageTool } from "./stage-hint.helper.ts";



describe("what is said of a tool that draws nothing", () => {
  it("should be what a click does with it, and what else there is to do", () => {
    expect(describeStageTool(EStageTool.ZOOM)).toEqual({ click: "Click to zoom in there", more: "Alt and click to zoom out, drag to fill the view with a frame" });
    expect(describeStageTool(EStageTool.COLOR)).toEqual({ click: "Click to copy a color", more: "The arrow keys go by a pixel, Enter takes it" });
  });
});
