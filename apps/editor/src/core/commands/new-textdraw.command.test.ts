import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { newTextDrawCommand } from "./new-textdraw.command.ts";



describe("the new text command", () => {
  it("should always be available", () => {
    expect(newTextDrawCommand.isAvailable()).toBe(true);
  });

  it("should take up the tool that draws a text, and add nothing yet", () => {
    newTextDrawCommand.run();

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.TEXT);
    expect(useDocumentStore.getState().history.past).toHaveLength(0);
  });
});
