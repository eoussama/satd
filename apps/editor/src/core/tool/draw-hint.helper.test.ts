import { describe, expect, it } from "vitest";

import { ECommand } from "../enums/command.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { describeDrawTool } from "./draw-hint.helper.ts";



describe("what is said of a tool that draws", () => {
  it("should be what a drag, a click and a key do, by the kind it draws", () => {
    expect(describeDrawTool(ETextDrawKind.TEXT)).toEqual({ drag: "Drag to draw a text", click: "Click for the usual size", key: "Enter for the middle" });
    expect(describeDrawTool(ETextDrawKind.PREVIEW).drag).toBe("Drag to draw a model preview");
  });

  it("should be no key where the user took it away", () => {
    expect(describeDrawTool(ETextDrawKind.BOX, { [ECommand.EDIT_CONTENT]: [] }).key).toBeNull();
  });
});
