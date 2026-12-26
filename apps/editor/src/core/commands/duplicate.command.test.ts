import type { ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { createTextDraw } from "@satd/model";
import { EPawnArgument } from "@satd/pawn";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useExportStore } from "../../state/export.state.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { giveName } from "../document/rename.helper.ts";
import { writeScript } from "../export/script.helper.ts";
import { shiftTextDraws } from "../move/move.helper.ts";
import { duplicateCommand } from "./duplicate.command.ts";



/**
 * @description
 * Add a TextDraw to the store's document
 *
 * @param id - The id of the TextDraw, which its name is made from
 */
function add(id: string): void {
  useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id, name: id.toUpperCase() })));
}

/**
 * @description
 * Read the TextDraws the store's document has
 *
 * @returns The TextDraws, in the order of the document
 */
function textdraws(): ReadonlyArray<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws;
}

describe("the duplicate command", () => {
  it("should not be available when nothing is selected", () => {
    add("a");

    expect(duplicateCommand.isAvailable()).toBe(false);
  });

  it("should put a copy of each selected TextDraw right after it, under a name of its own", () => {
    add("a");
    add("b");
    useDocumentStore.getState().select(["a"]);

    expect(duplicateCommand.isAvailable()).toBe(true);

    duplicateCommand.run();

    expect(textdraws().map(textdraw => textdraw.name)).toEqual(["A", "A2", "B"]);
    expect(new Set(textdraws().map(textdraw => textdraw.id)).size).toBe(3);
  });

  it("should select the copies in place of what was selected", () => {
    add("a");
    add("b");
    useDocumentStore.getState().select(["b", "a"]);

    duplicateCommand.run();

    const copies = textdraws().filter(textdraw => !["a", "b"].includes(textdraw.id)).map(textdraw => textdraw.id);

    expect(copies).toHaveLength(2);
    expect(useDocumentStore.getState().selection).toEqual(copies);
  });

  it("should be one step, which one undo takes back, with the original selected again", () => {
    add("a");
    useDocumentStore.getState().select(["a"]);

    duplicateCommand.run();

    expect(undoLabel(useDocumentStore.getState().history)).toBe("Duplicate");

    useDocumentStore.getState().undo();

    expect(textdraws().map(textdraw => textdraw.id)).toEqual(["a"]);
    expect(useDocumentStore.getState().selection).toEqual(["a"]);
  });

  it("should not duplicate again while its shortcut is held", () => {
    expect(duplicateCommand.repeats).toBe(false);
  });

  it("should not put a second copy of the same TextDraw right on the first", () => {
    add("a");
    useDocumentStore.getState().select(["a"]);
    duplicateCommand.run();
    useDocumentStore.getState().select(["a"]);
    duplicateCommand.run();

    expect(textdraws().map(textdraw => textdraw.position.x).toSorted((one, other) => one - other)).toEqual([0, 8, 16]);
  });

  it("should have the copy of an imported TextDraw export what its code computed, but for the place it was moved from", () => {
    useDocumentStore.getState().change("Import", document => addTextDraw(document, createTextDraw({ id: "a", name: "A", text: "Bank", color: 0x112233FF })));
    useExportStore.getState().remember({ a: { setters: [], arguments: {
      [EPawnArgument.X]: { source: "HUD_X", value: 0 },
      [EPawnArgument.COLOR]: { source: "gColor", value: 0x112233FF },
    } } });
    useDocumentStore.getState().select(["a"]);
    duplicateCommand.run();

    const { code } = writeScript(textdraws(), useExportStore.getState().settings);

    expect(code).toContain("A = TextDrawCreate(HUD_X, 0.0, \"Bank\");");
    expect(code).toContain("TextDrawColour(A, gColor);");
    expect(code).toContain("A2 = TextDrawCreate(8.0, 8.0, \"Bank\");");
    expect(code).toContain("TextDrawColour(A2, gColor);");
  });

  describe("again", () => {
    /**
     * @description
     * Read where every TextDraw is
     *
     * @returns The places, in the order of the document
     */
    const places = (): Array<readonly [x: number, y: number]> => textdraws().map(({ position }) => [Number(position.x.toFixed(2)), Number(position.y.toFixed(2))]);

    /**
     * @description
     * Move what is selected
     *
     * @param x - How far across
     * @param y - How far down
     */
    const move = (x: number, y: number): void => {
      const { change, selection } = useDocumentStore.getState();

      change("Nudge", document => shiftTextDraws(document, selection, { x, y }));
    };

    it("should go as far as the copy was moved, as often as it is asked for", () => {
      add("a");
      useDocumentStore.getState().select(["a"]);
      duplicateCommand.run();
      move(92.1, -8);
      duplicateCommand.run();
      duplicateCommand.run();

      expect(places()).toEqual([[0, 0], [100.1, 0], [200.2, 0], [300.3, 0]]);

      // Moved again, it is the new distance that is repeated.
      move(0, 50);
      duplicateCommand.run();

      expect(places().at(-1)).toEqual([400.4, 100]);
    });

    it("should go as far from a copy that was given a name once it was in its place", () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "Card", name: "Card" })));
      useDocumentStore.getState().select(["Card"]);
      duplicateCommand.run();
      move(92, -8);
      giveName("Card2", "Second");

      expect(useDocumentStore.getState().selection).toEqual(["Second"]);

      duplicateCommand.run();

      expect(places()).toEqual([[0, 0], [100, 0], [200, 0]]);
    });

    it("should keep several together, each as far from its own copy", () => {
      add("a");
      add("b");
      useDocumentStore.getState().select(["b"]);
      move(20, 10);
      useDocumentStore.getState().select(["a", "b"]);
      duplicateCommand.run();
      move(92, -8);
      duplicateCommand.run();

      expect(places()).toEqual([[0, 0], [20, 10], [100, 0], [120, 10], [200, 0], [220, 10]]);
    });

    it("should lie a little down and to the right as ever while the copy is where it was put, or right on what it is a copy of", () => {
      add("a");
      useDocumentStore.getState().select(["a"]);
      duplicateCommand.run();
      duplicateCommand.run();

      expect(places()).toEqual([[0, 0], [8, 8], [16, 16]]);

      move(-8, -8);
      duplicateCommand.run();

      expect(places().at(-1)).toEqual([16, 16]);
    });

    it("should forget how far it went once something else was selected, or the copies were moved apart", () => {
      add("a");
      add("b");
      useDocumentStore.getState().select(["a"]);
      duplicateCommand.run();
      move(92, 0);

      const { selection } = useDocumentStore.getState();

      useDocumentStore.getState().select(["b"]);
      useDocumentStore.getState().select([...selection]);
      duplicateCommand.run();

      expect(places()).toContainEqual([108, 16]);

      useDocumentStore.getState().select(["a", "b"]);
      duplicateCommand.run();
      useDocumentStore.getState().change("Nudge", document => shiftTextDraws(document, useDocumentStore.getState().selection.slice(0, 1), { x: 200, y: 0 }));

      const apart = useDocumentStore.getState().selection.map(id => textdraws().find(textdraw => textdraw.id === id)!.position);

      duplicateCommand.run();

      const copies = useDocumentStore.getState().selection.map(id => textdraws().find(textdraw => textdraw.id === id)!.position);

      expect(copies.map(({ x }, index) => x - apart[index]!.x)).toEqual([8, 8]);
    });

    it("should go on from the copy an undo leads back to", () => {
      add("a");
      useDocumentStore.getState().select(["a"]);
      duplicateCommand.run();
      move(92, -8);
      duplicateCommand.run();
      useDocumentStore.getState().undo();
      duplicateCommand.run();

      expect(places()).toEqual([[0, 0], [100, 0], [200, 0]]);
    });
  });
});
