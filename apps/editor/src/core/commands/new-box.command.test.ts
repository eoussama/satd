import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { newBoxCommand } from "./new-box.command.ts";



describe("the new box command", () => {
  it("should always be available", () => {
    expect(newBoxCommand.isAvailable()).toBe(true);
  });

  it("should take up the tool that draws a box, and add nothing yet", () => {
    newBoxCommand.run();

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.BOX);
    expect(useDocumentStore.getState().history.past).toHaveLength(0);
  });
});
