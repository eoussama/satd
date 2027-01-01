import type { TPieceValues } from "@satd/model";

import { EPieceKind } from "@satd/model";
import { layPiece } from "@satd/piece";
import { isPiece, listByHand, shiftCopies } from "@satd/prefab";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { giveClipboard } from "../../test/clipboard.ts";
import { nest } from "../../test/groups.ts";
import { makePalette } from "../../test/palettes.ts";
import { editPiece, putPiece, readSaid, readTextDraw } from "../../test/pieces.ts";
import { copySelection, cutSelection, pasteFromClipboard } from "../clipboard/clipboard.helper.ts";
import { duplicateCommand } from "../commands/duplicate.command.ts";
import { duplicateTextDraws, insertTextDraws } from "../document/document.helper.ts";
import { giveGroupName, ungroupSelection } from "../group/change.helper.ts";
import { shiftTextDraw } from "../move/move.helper.ts";
import { followInHistory, followPalettes } from "../palette/follow.helper.ts";
import { settleAside } from "../palette/settle.helper.ts";
import { changeSelection } from "../properties/edit.helper.ts";
import { createMoveDrag } from "../tool/move-drag.helper.ts";



const KEYS = { shift: false, alt: false, mod: true };

/**
 * @description
 * Read the ids of the TextDraws of the project that is on
 *
 * @returns The ids
 */
function ids(): ReadonlyArray<string> {
  return useDocumentStore.getState().history.present.state.textdraws.map(({ id }) => id);
}

/**
 * @description
 * Set what is ready-made in the project, as one step
 *
 * @param values - What it is set to
 */
function set(values: TPieceValues): void {
  useDocumentStore.getState().change("Set", document => ({ ...document, groups: document.groups.map(group => group.piece === undefined ? group : { ...group, piece: { ...group.piece, values: { ...group.piece.values, ...values } } }) }));
}

describe("what is ready-made in a project", () => {
  beforeEach(() => {
    useViewStore.setState({ screen: { width: 1920, height: 1080 }, camera: { x: 0, y: 0, zoom: 1 } });
    editPiece(EPieceKind.BUTTON);
  });

  it("should be set to what all that takes it is given, whoever gives it, for one undo to take back", () => {
    useDocumentStore.getState().select(["button_label"]);
    changeSelection("Set text", textdraw => ({ ...textdraw, text: "Buy" }));

    expect(readSaid().values.text).toBe("Buy");
    expect(readTextDraw("button_label")).not.toHaveProperty("own");

    useDocumentStore.getState().undo();

    expect(readSaid().values.text).toBe("Button");
  });

  it("should stay selected with what comes into it, and have it hidden or locked where all of it is", () => {
    set({ corner: 0 });

    expect(useDocumentStore.getState()).toMatchObject({ selection: ["button_fill", "button_label"], selectedGroups: ["button"] });

    useDocumentStore.getState().setHidden(ids(), true);
    set({ corner: 8 });

    expect(useDocumentStore.getState().selection).toHaveLength(7);
    expect(useDocumentStore.getState().hidden).toEqual(new Set(ids()));

    useDocumentStore.getState().setHidden(["button_fill"], false);
    set({ corner: 0 });
    set({ corner: 3 });

    expect(useDocumentStore.getState().hidden).toEqual(new Set(["button_label"]));
  });

  it("should go along with a drag and come back where it began, with every name it had", () => {
    const before = useDocumentStore.getState().history.present.state;
    const drag = createMoveDrag({ x: 330, y: 250 }, "button_fill");

    drag?.move({ x: 340, y: 260 }, KEYS);

    expect(readSaid().place.x).toBeCloseTo(100 + 10 / 3, 0);

    drag?.move({ x: 330, y: 250 }, KEYS);
    drag?.end();

    expect(useDocumentStore.getState().history.present.state).toBe(before);

    useDocumentStore.getState().beginGesture("Change corner");

    for (const corner of [4, 0, 12]) {
      useDocumentStore.getState().updateGesture(document => ({ ...document, groups: document.groups.map(group => ({ ...group, piece: { ...group.piece!, values: { ...group.piece!.values, corner } } })) }));
    }

    expect(ids()).toEqual(["button_top_left", "button_top_right", "button_fill", "button_label"]);

    useDocumentStore.getState().cancelGesture();

    expect(ids()).toHaveLength(7);
  });

  it("should leave a part that is locked where it is, as by hand", () => {
    useDocumentStore.getState().setLocked(["button_label"], true);
    createMoveDrag({ x: 330, y: 250 }, "button_fill")?.move({ x: 360, y: 250 }, KEYS);

    expect(readSaid().place.x).toBeCloseTo(110, 0);
    expect(readTextDraw("button_label").own).toEqual(["position"]);
    expect(readTextDraw("button_top_left")).not.toHaveProperty("own");
  });

  it("should be another one of its own once it is duplicated, dragged off with Alt or pasted, and all of its parts be parts", async () => {
    giveClipboard();
    duplicateCommand.run();

    expect(readSaid("button 2")).toMatchObject({ place: { x: 108, y: 108 }, without: [] });

    set({ corner: 0 });

    expect(ids()).toHaveLength(4);

    editPiece(EPieceKind.BUTTON);
    createMoveDrag({ x: 330, y: 250 }, "button_fill")?.move({ x: 360, y: 250 }, { ...KEYS, alt: true });
    useDocumentStore.getState().commitGesture();

    expect([readSaid("button").place.x, Math.round(readSaid("button 2").place.x)]).toEqual([100, 110]);

    editPiece(EPieceKind.BUTTON);
    await copySelection();
    useDocumentStore.getState().open(nest("a"));
    await pasteFromClipboard();

    const { history, selectedGroups } = useDocumentStore.getState();

    expect(selectedGroups).toEqual(["button"]);
    expect(listByHand(history.present.state, "button")).toEqual([]);
    expect(history.present.state.textdraws.filter(({ part }) => part !== undefined)).toHaveLength(7);
  });

  it("should be laid out for where it comes to stand, as the pixels of the screen fall there, once it is pasted or duplicated", () => {
    const { groups, textdraws } = useDocumentStore.getState().history.present.state;
    const offset = { x: 0.3, y: 0.7 };
    const [pasted] = insertTextDraws(nest(), textdraws.map(textdraw => shiftTextDraw(textdraw, offset)), shiftCopies(groups, offset));
    const { document } = duplicateTextDraws({ ...nest(), groups, textdraws }, textdraws.map(({ id }) => id), [offset], ["button"]);

    for (const [made, id] of [[pasted, "button"], [document, "button 2"]] as const) {
      const { piece } = made.groups.filter(isPiece).find(group => group.id === id)!;
      const parts = made.textdraws.filter(({ group }) => group === id);

      expect(piece.place.x).toBeCloseTo(100.3, 4);
      expect(parts.map(({ part, position, textSize }) => [part, position, textSize])).toEqual(layPiece(piece).map(({ id: part, position, textSize }) => [part, position, textSize]));
    }
  });

  it("should have the steps of a ring counted on from those there are, in the order they go around, however they come in", () => {
    const steps = (id: string): ReadonlyArray<[string, string]> => useDocumentStore.getState().history.present.state.textdraws.flatMap(({ group, name, part = "" }): Array<[string, string]> => group === id && part.startsWith("radial_step") ? [[part, name]] : []).toSorted(([first], [second]) => Number(first.slice(12)) - Number(second.slice(12)));

    const count = (from: number, to: number, first: number): Array<[string, string]> => Array.from({ length: to - from + 1 }, (_, index) => [`radial_step_${from + index}`, `radial_step_${first + index}`]);

    editPiece(EPieceKind.RADIAL, { dots: 8 });
    duplicateCommand.run();
    expect(steps("radial")).toEqual(count(1, 8, 1));
    expect(steps("radial 2")).toEqual(count(1, 8, 9));

    useDocumentStore.getState().open(putPiece(useDocumentStore.getState().history.present.state, EPieceKind.RADIAL, { dots: 8 }));
    expect(steps("radial 3")).toEqual(count(1, 8, 17));

    // The ones there are keep their names as more of them come.
    set({ dots: 12 });
    expect(steps("radial")).toEqual([...count(1, 8, 1), ...count(9, 12, 25)]);
  });

  it("should be without what stays behind as it is cut, or is hidden as it is dragged off", async () => {
    giveClipboard();
    useDocumentStore.getState().setLocked(["button_label"], true);
    await cutSelection();

    expect(ids()).toEqual(["button_label"]);
    expect(readSaid().without).toHaveLength(6);

    useDocumentStore.getState().setLocked(["button_label"], false);
    await pasteFromClipboard();

    expect(readSaid("button 2").without).toEqual(["button_label"]);

    const { copies, document } = duplicateTextDraws(putPiece(nest(), EPieceKind.BAR), ["bar_back"], undefined, ["bar"]);

    expect(copies).toEqual(["bar_back2"]);
    expect(document.groups.find(({ id }) => id === "bar 2")?.piece?.without).toEqual(["bar_fill"]);
  });

  it("should go on under another name, and be plain TextDraws once it is ungrouped", () => {
    giveGroupName("button", "Buy");

    expect(readSaid("Buy").kind).toBe("button");

    useDocumentStore.getState().select([], ["Buy"]);
    ungroupSelection();

    expect(useDocumentStore.getState().history.present.state.groups).toEqual([]);
    expect(ids()).toHaveLength(7);
  });
});

describe("what is ready-made and set to the color of a palette", () => {
  const PALETTE = makePalette("p", { sky: 0x6FB7E9FF, ink: 0x10141FFF });
  const night = { ...PALETTE, colors: PALETTE.colors.map(color => color.id === "sky" ? { ...color, color: 0x000000FF } : color) };

  beforeEach(() => {
    useViewStore.setState({ screen: { width: 1920, height: 1080 } });
    usePaletteStore.getState().put(PALETTE.id, PALETTE);
    editPiece(EPieceKind.GRADIENT);
    useDocumentStore.getState().change("Follow", document => ({
      ...document,
      palettes: [PALETTE],
      groups: document.groups.map(group => ({ ...group, piece: { ...group.piece!, named: { from: { palette: "p", color: "sky" }, to: { palette: "p", color: "ink" } } } })),
    }));
  });

  it("should have every strip between two colors go along with them, in the project that is on and in any other", () => {
    const before = useDocumentStore.getState().history.present.state;

    expect(readSaid().values).toMatchObject({ from: 0x6FB7E9FF, to: 0x10141FFF });
    expect(before.textdraws.map(({ color }) => color)).toContain(0x6FB7E9FF);

    const followed = followPalettes(before, [{ before: PALETTE, after: night, index: 0 }]);
    const aside = settleAside(before, { ...before, palettes: [night] });

    expect(followed.textdraws[0]?.color).toBe(0x000000FF);
    expect(new Set(followed.textdraws.map(({ color }) => color)).size).toBe(12);
    expect(aside.textdraws).toEqual(followed.textdraws);
  });

  it("should leave no step in another project where a palette becomes what it was", () => {
    const { history } = useDocumentStore.getState();
    const changed = followInHistory(history, [{ before: PALETTE, after: night, index: 0 }], "Change sky");
    const back = followInHistory(changed, [{ before: night, after: PALETTE, index: 0 }], "Undo");

    expect(changed.past).toHaveLength(history.past.length + 1);
    expect(back.past).toHaveLength(history.past.length);
    expect(back.present.state).toBe(history.present.state);
  });
});
