import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { newSpriteCommand } from "./new-sprite.command.ts";



describe("the new sprite command", () => {
  it("should always be available", () => {
    expect(newSpriteCommand.isAvailable()).toBe(true);
  });

  it("should take up the tool that draws a sprite, and add nothing yet", () => {
    newSpriteCommand.run();

    expect(useToolStore.getState().tool).toBe(ETextDrawKind.SPRITE);
    expect(useDocumentStore.getState().history.past).toHaveLength(0);
  });
});
