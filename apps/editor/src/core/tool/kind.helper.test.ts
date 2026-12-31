import { describe, expect, it } from "vitest";

import { EStageTool } from "../enums/stage-tool.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { isDrawTool } from "./kind.helper.ts";



describe("whether a tool draws", () => {
  it("should be so for each that puts something on the canvas", () => {
    expect(Object.values(EToolKind).map(isDrawTool)).toEqual([true, true, true, true, true]);
  });

  it("should not be so for one that does something else there, nor for none", () => {
    expect([...Object.values(EStageTool), null].some(isDrawTool)).toBe(false);
  });
});
