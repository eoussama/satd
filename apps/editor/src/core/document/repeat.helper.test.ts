import type { IVector2 } from "@satd/model";

import { createTextDraw } from "@satd/model";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { moveTextDraw } from "../textdraw/textdraw.helper.ts";
import { duplicateTextDraws } from "./document.helper.ts";
import { carryCopies, findRepeatOffset, noteCopies } from "./repeat.helper.ts";



/**
 * @description
 * Make copies of what is selected and take note of them, as duplicating does
 *
 * @param offset - How far they are put
 * @param isChosen - Whether that is somebody's choice, as after a drag
 */
function copy(offset: IVector2, isChosen: boolean = false): void {
  const { change, history, selection } = useDocumentStore.getState();
  const duplication = duplicateTextDraws(history.present.state, selection, offset);

  change("Duplicate", () => duplication.document, null, duplication.copies);
  noteCopies(history.present.state.textdraws, duplication, isChosen ? null : offset);
}

/**
 * @description
 * Move one TextDraw of the document
 *
 * @param id - The id of the TextDraw
 * @param offset - How far it goes
 */
function move(id: string, offset: IVector2): void {
  useDocumentStore.getState().change("Move", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === id ? moveTextDraw(textdraw, offset) : textdraw) }));
}

describe("how far the next copies go", () => {
  beforeEach(() => {
    useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws: [createTextDraw({ id: "A", name: "A" }), createTextDraw({ id: "B", name: "B", position: { x: 50, y: 0 } })] }), null, ["A", "B"]);
  });

  it("should not be known of what is no copy, or was left where the editor put it", () => {
    expect(findRepeatOffset()).toBeNull();

    copy({ x: 8, y: 8 });

    expect(findRepeatOffset()).toBeNull();
  });

  it("should be as far as they were moved or dragged from what they are copies of", () => {
    copy({ x: 8, y: 8 });
    ["A2", "B2"].forEach(id => move(id, { x: 100, y: -8 }));

    expect(findRepeatOffset()).toEqual({ x: 108, y: 0 });

    copy({ x: 30, y: 0 }, true);

    expect(findRepeatOffset()).toEqual({ x: 30, y: 0 });
  });

  it("should not be known once they were moved apart, or something else was selected", () => {
    copy({ x: 30, y: 0 }, true);

    const { select, selection } = useDocumentStore.getState();

    move("A2", { x: 1, y: 0 });
    expect(findRepeatOffset()).toBeNull();

    move("A2", { x: -1, y: 0 });
    expect(findRepeatOffset()).toEqual({ x: 30, y: 0 });

    select(["A"]);
    select([...selection]);
    expect(findRepeatOffset()).toBeNull();
  });

  it("should still be known when one of them goes by another id", () => {
    copy({ x: 30, y: 0 }, true);

    const { change, selection } = useDocumentStore.getState();
    const follow = (id: string): string => id === "A2" ? "Card" : id;

    change("Rename", document => ({ ...document, textdraws: document.textdraws.map(textdraw => ({ ...textdraw, id: follow(textdraw.id) })) }), null, selection.map(follow));
    expect(findRepeatOffset()).toBeNull();

    carryCopies(selection, follow);
    expect(findRepeatOffset()).toEqual({ x: 30, y: 0 });
  });
});
