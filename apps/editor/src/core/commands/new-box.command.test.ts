import { undoLabel } from "@satd/history";
import { validateDocument } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { newBoxCommand } from "./new-box.command.ts";



describe("the new box command", () => {
  it("should always be available", () => {
    expect(newBoxCommand.isAvailable()).toBe(true);
  });

  it("should add a box to the document and select it, as one step", () => {
    newBoxCommand.run();

    const { history, selection } = useDocumentStore.getState();
    const [added] = history.present.state.textdraws;

    expect(getTextDrawKind(added!)).toBe(ETextDrawKind.BOX);
    expect(selection).toEqual([added?.id]);
    expect(history.past).toHaveLength(1);
    expect(undoLabel(history)).toBe("Add box");
  });

  it("should add nothing the game would refuse", () => {
    newBoxCommand.run();
    newBoxCommand.run();

    expect(validateDocument(useDocumentStore.getState().history.present.state)).toEqual([]);
  });
});
