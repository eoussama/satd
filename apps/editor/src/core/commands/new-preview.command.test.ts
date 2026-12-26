import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { newPreviewCommand } from "./new-preview.command.ts";



describe("the new model preview command", () => {
  it("should always be available", () => {
    expect(newPreviewCommand.isAvailable()).toBe(true);
  });

  it("should take up the tool that draws a model preview, and add nothing yet", () => {
    newPreviewCommand.run();

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.PREVIEW);
    expect(useDocumentStore.getState().history.past).toHaveLength(0);
  });
});
