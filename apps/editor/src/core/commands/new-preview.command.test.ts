import { undoLabel } from "@satd/history";
import { validateDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { newPreviewCommand } from "./new-preview.command.ts";



describe("the new model preview command", () => {
  it("should always be available", () => {
    expect(newPreviewCommand.isAvailable()).toBe(true);
  });

  it("should add a model preview to the document and select it, as one step", () => {
    newPreviewCommand.run();

    const { history, selection } = useDocumentStore.getState();
    const [added] = history.present.state.textdraws;

    expect(getTextDrawKind(added!)).toBe(ETextDrawKind.PREVIEW);
    expect(selection).toEqual([added?.id]);
    expect(history.past).toHaveLength(1);
    expect(undoLabel(history)).toBe("Add model preview");
  });

  it("should add nothing the game would refuse", () => {
    newPreviewCommand.run();
    newPreviewCommand.run();

    expect(validateDocument(useDocumentStore.getState().history.present.state)).toEqual([]);
  });
});
