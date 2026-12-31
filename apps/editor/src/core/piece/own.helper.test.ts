import type { readTextDraw } from "../../test/pieces.ts";
import { undoLabel } from "@satd/history";
import { EPieceKind } from "@satd/model";

import { describe, expect, it } from "vitest";
import { useDocumentStore } from "../../state/document.state.ts";
import { editPiece } from "../../test/pieces.ts";
import { putBackCommand } from "../commands/put-back.command.ts";
import { editTextDraws } from "../properties/edit.helper.ts";
import { describeByHand, listMeantByHand, readMeantPieces } from "./own.helper.ts";



/**
 * @description
 * Say what was changed by hand on what is meant
 *
 * @returns Each change with what it was made on
 */
function said(): ReadonlyArray<string> {
  const { state } = useDocumentStore.getState().history.present;

  return readMeantPieces().flatMap(meant => describeByHand(state, meant)).map(({ subject, what }) => `${subject}: ${what}`);
}

/**
 * @description
 * Change a part by itself
 *
 * @param id - The part
 * @param change - What of it
 */
function change(id: string, change: Partial<ReturnType<typeof readTextDraw>>): void {
  useDocumentStore.getState().change("Edit", document => editTextDraws(document, [id], textdraw => ({ ...textdraw, ...change })));
}

describe("what was changed by hand on something ready-made", () => {
  it("should be listed for all of it, and for one part that is selected by itself", () => {
    editPiece(EPieceKind.BUTTON);
    expect(said()).toEqual([]);

    change("button_fill", { color: 0xFF0000FF });
    change("button_label", { outline: 1 });
    useDocumentStore.getState().change("Delete", document => ({ ...document, textdraws: document.textdraws.filter(({ id }) => id !== "button_sides") }));
    useDocumentStore.getState().select([], ["button"]);
    expect(said()).toEqual(["button_fill: Color", "button_label: Outline", "button_sides: Taken out"]);

    useDocumentStore.getState().select(["button_label"]);
    expect(said()).toEqual(["button_label: Outline"]);

    useDocumentStore.getState().select(["button_top_left"]);
    expect(said()).toEqual([]);
    expect(readMeantPieces()).toHaveLength(1);
  });

  it("should be put back as the settings have it, as one step", () => {
    editPiece(EPieceKind.BUTTON);
    expect(putBackCommand.isAvailable()).toBe(false);

    const { textdraws } = useDocumentStore.getState().history.present.state;

    change("button_fill", { color: 0xFF0000FF });
    useDocumentStore.getState().change("Delete", document => ({ ...document, textdraws: document.textdraws.filter(({ id }) => id !== "button_sides") }));
    useDocumentStore.getState().select([], ["button"]);
    expect(putBackCommand.isAvailable()).toBe(true);

    putBackCommand.run();
    expect(useDocumentStore.getState().history.present.state.textdraws).toEqual(textdraws);
    expect(undoLabel(useDocumentStore.getState().history)).toBe("Put back");
    expect(putBackCommand.isAvailable()).toBe(false);
  });

  it("should stay on what is locked", () => {
    editPiece(EPieceKind.BUTTON);
    change("button_fill", { color: 0xFF0000FF });
    useDocumentStore.setState({ locked: new Set(["button_fill"]) });

    expect(listMeantByHand()).toEqual([]);
    expect(putBackCommand.isAvailable()).toBe(false);
  });
});
