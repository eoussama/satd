import { undoLabel } from "@satd/history";
import { validateDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { newSpriteCommand } from "./new-sprite.command.ts";



describe("the new sprite command", () => {
  it("should always be available", () => {
    expect(newSpriteCommand.isAvailable()).toBe(true);
  });

  it("should add a sprite to the document and select it, as one step", () => {
    newSpriteCommand.run();

    const { history, selection } = useDocumentStore.getState();
    const [added] = history.present.state.textdraws;

    expect(getTextDrawKind(added!)).toBe(ETextDrawKind.SPRITE);
    expect(selection).toEqual([added?.id]);
    expect(history.past).toHaveLength(1);
    expect(undoLabel(history)).toBe("Add sprite");
  });

  it("should add nothing the game would refuse", () => {
    newSpriteCommand.run();
    newSpriteCommand.run();

    expect(validateDocument(useDocumentStore.getState().history.present.state)).toEqual([]);
  });
});
