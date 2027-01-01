import type { ITextDraw } from "@satd/model";

import { undoLabel } from "@satd/history";
import { createTextDraw, EFont, EPieceKind, groupMembers } from "@satd/model";
import { beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { useSampleStore } from "../../state/sample.state.ts";
import { editNest } from "../../test/groups.ts";
import { follow, keepPalettes, SHOP } from "../../test/palettes.ts";
import { editPiece, putPiece, readSaid } from "../../test/pieces.ts";
import { COLOR_FIELDS, KIND_COLOR_FIELDS } from "../consts/fields.const.ts";
import { PIECE_FIELDS } from "../consts/piece-fields.const.ts";
import { selectUnits, toGroupUnit } from "../group/unit.helper.ts";
import { describeColorGoal, giveColor, toFieldGoal, toGivenColor, toPieceGoal } from "./give.helper.ts";



const GOLD = { color: 0xF2C14E80, isGiven: true };
const WALL = { color: 0x4C8373FF, isGiven: false };

/**
 * @description
 * Read a TextDraw of the document
 *
 * @param id - Its id
 * @returns The TextDraw
 */
function read(id: string): ITextDraw {
  return useDocumentStore.getState().history.present.state.textdraws.find(textdraw => textdraw.id === id)!;
}

/**
 * @description
 * Tell what the last step is called, and how many there are
 *
 * @returns The two
 */
function readStep(): [name: string | null, steps: number] {
  const { history } = useDocumentStore.getState();

  return [undoLabel(history), history.past.length];
}

describe("what a taken color is given to", () => {
  beforeEach(() => {
    const textdraws = [
      createTextDraw({ id: "text", name: "text", text: "Text", useBox: true, color: 0xE1E1E1FF, boxColor: 0x11111180 }),
      createTextDraw({ id: "box", name: "box", text: "_", useBox: true, color: 0xE1E1E1FF, boxColor: 0x11111180 }),
      createTextDraw({ id: "sprite", name: "sprite", font: EFont.SPRITE, color: 0xFFFFFF40 }),
      createTextDraw({ id: "car", name: "car", font: EFont.PREVIEW, color: 0xFFFFFF00 }),
    ];

    useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws }));
  });

  it("should be the color of a text, that of a box, and the tint of a picture, each as one step by its name", () => {
    const given = ["text", "box", "sprite", "car"].map((id) => {
      useDocumentStore.getState().select([id]);
      giveColor(GOLD);

      return [readStep(), read(id).color, read(id).boxColor];
    });

    expect(given).toEqual([
      [["Change color", 2], 0xF2C14E80, 0x11111180],
      [["Change box color", 3], 0xE1E1E1FF, 0xF2C14E80],
      [["Change tint", 4], 0xF2C14E80, read("sprite").boxColor],
      [["Change tint", 5], 0xF2C14E80, read("car").boxColor],
    ]);
  });

  it("should be the main color of each of several kinds, in one step", () => {
    useDocumentStore.getState().select(["text", "box", "sprite", "car"]);
    giveColor(GOLD);

    expect(readStep()).toEqual(["Change color", 2]);
    expect([read("text").color, read("box").boxColor, read("sprite").color, read("car").color]).toEqual([0xF2C14E80, 0xF2C14E80, 0xF2C14E80, 0xF2C14E80]);
    expect([read("text").boxColor, read("box").color]).toEqual([0x11111180, 0xE1E1E1FF]);
  });

  it("should keep the alpha each has where the color only shows, and be solid where that was none", () => {
    useDocumentStore.getState().select(["text", "box", "sprite", "car"]);
    giveColor(WALL);

    expect([read("text").color, read("box").boxColor, read("sprite").color, read("car").color]).toEqual([0x4C8373FF, 0x4C837380, 0x4C837340, 0x4C8373FF]);
    expect(toGivenColor({ color: 0x4C837300, isGiven: true }, 0xFFFFFFFF)).toBe(0x4C837300);
  });

  it("should be the color something ready-made is painted with, by itself and in a group, and not that of what is written on it", () => {
    editPiece(EPieceKind.BUTTON);
    giveColor(GOLD);
    expect([readSaid().values.color, read("button_fill").color, read("button_label").color, readStep()]).toEqual([0xF2C14E80, 0xF2C14E80, 0xFFFFFFFF, ["Change color", 1]]);
    expect(describeColorGoal()).toBe("Click to take a color for button");

    const { state } = useDocumentStore.getState().history.present;

    useDocumentStore.getState().open(groupMembers(putPiece(state, EPieceKind.GRADIENT), { textdraws: [], groups: ["button", "gradient"] }, { id: "Card", name: "Card" }));
    selectUnits([toGroupUnit("Card")]);
    giveColor(WALL);
    expect([readSaid("button").values.color, readSaid("gradient").values.from, read("button_label").color, read("gradient_12").color]).toEqual([0x4C837380, 0x4C8373FF, 0xFFFFFFFF, 0x121A26FF]);

    // The words of a button that are selected by themselves take it.
    useDocumentStore.getState().select(["button_label"]);
    giveColor(GOLD);
    expect([readSaid("button").values["text-color"], readSaid("button").values.color]).toEqual([0xF2C14E80, 0x4C837380]);
  });

  it("should be taken for one color of what is ready-made", () => {
    editPiece(EPieceKind.WINDOW);

    const goal = toPieceGoal(PIECE_FIELDS.window.find(({ setting }) => setting.key === "bar-color")!, null);

    expect(goal.hint).toBe("Click to take a color for window");
    goal.give(WALL);
    expect([readSaid().values["bar-color"], readStep()]).toEqual([0x4C8373FF, ["Change bar color", 1]]);
  });

  it("should bring what it follows to what is ready-made too, as its main color and as the one it was taken for", () => {
    const taken = { color: 0xF2C14E80, isGiven: true, named: follow("gold", 0x80) };

    keepPalettes(SHOP);
    editPiece(EPieceKind.WINDOW);
    giveColor(taken);
    expect([readSaid().named, read("window_body").named, read("window_bar").named, readStep()]).toEqual([{ color: taken.named }, { color: taken.named }, undefined, ["Change color", 1]]);

    toPieceGoal(PIECE_FIELDS.window.find(({ setting }) => setting.key === "bar-color")!, null).give({ ...taken, color: 0xF2C14EFF, named: follow("gold") });
    expect([readSaid().named, read("window_bar").named]).toEqual([{ "color": taken.named, "bar-color": follow("gold") }, { color: follow("gold") }]);

    // One that follows none is a color like any other.
    toPieceGoal(PIECE_FIELDS.window.find(({ setting }) => setting.key === "bar-color")!, null).give(WALL);
    expect([readSaid().named, readSaid().values["bar-color"]]).toEqual([{ color: taken.named }, 0x4C8373FF]);
  });

  it("should be all of a group, and no step where nothing changes", () => {
    editNest({ Card: ["a", "b"] });
    selectUnits([toGroupUnit("Card")]);
    giveColor(GOLD);
    expect([read("a").color, read("b").color, readStep()[1]]).toEqual([0xF2C14E80, 0xF2C14E80, 1]);

    giveColor(GOLD);
    expect(readStep()[1]).toBe(1);
  });

  it("should be the one color it was taken for, of those the game reads it for", () => {
    useDocumentStore.getState().select(["text", "sprite"]);
    useSampleStore.getState().aim(toFieldGoal(COLOR_FIELDS.boxColor, null));
    giveColor(WALL);

    expect(readStep()).toEqual(["Change box color", 2]);
    expect([read("text").boxColor, read("text").color, read("sprite").color]).toEqual([0x4C837380, 0xE1E1E1FF, 0xFFFFFF40]);
  });

  it("should bring what it follows, to every kind and to the one color it was taken for, and go on without it where only the number is taken", () => {
    const taken = { color: 0x10141F80, isGiven: true, named: follow("ink", 0x80) };

    keepPalettes(SHOP);
    useDocumentStore.getState().select(["text", "box"]);
    giveColor(taken);
    expect([read("text"), read("box")].map(({ color, boxColor, named }) => [color, boxColor, named])).toEqual([
      [0x10141F80, 0x11111180, { color: taken.named }],
      [0xE1E1E1FF, 0x10141F80, { boxColor: taken.named }],
    ]);
    expect(readStep()[1]).toBe(2);

    // One that is the very same number changes nothing, and what was followed still is.
    giveColor({ color: 0x10141F80, isGiven: true });
    expect(read("text").named).toEqual({ color: taken.named });

    useSampleStore.getState().aim(toFieldGoal(COLOR_FIELDS.boxColor, null));
    giveColor({ color: 0xF2C14EFF, isGiven: true, named: follow("gold") });
    expect(read("text").named).toEqual({ color: taken.named, boxColor: follow("gold") });

    useSampleStore.getState().aim(null);
    giveColor(GOLD);
    expect([read("text").color, read("text").named]).toEqual([0xF2C14E80, { boxColor: follow("gold") }]);
  });

  it("should be the clipboard with nothing selected, as Pawn writes it, in the very call", () => {
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();

    useDocumentStore.getState().select([]);
    giveColor(WALL);
    giveColor(GOLD);

    expect(writeText.mock.calls).toEqual([["0x4C8373FF"], ["0xF2C14E80"]]);
    expect(readStep()[1]).toBe(1);
  });
});

describe("what is said of the color picker", () => {
  beforeEach(() => {
    const textdraws = ["one", "two"].flatMap(name => [
      createTextDraw({ id: `${name}_text`, name: `${name}_text`, text: "Text" }),
      createTextDraw({ id: `${name}_box`, name: `${name}_box`, text: "_", useBox: true }),
      createTextDraw({ id: `${name}_icon`, name: `${name}_icon`, font: EFont.SPRITE }),
    ]);

    useDocumentStore.getState().change("Fill", document => ({ ...document, textdraws }));
  });

  it("should be what the color is to what is selected, by its name, or by how many they are", () => {
    const say = (...ids: ReadonlyArray<string>): string => {
      useDocumentStore.getState().select(ids);

      return describeColorGoal();
    };

    expect([say("one_text"), say("one_box"), say("one_icon")]).toEqual(["Click to take a text color for one_text", "Click to take a box color for one_box", "Click to take a tint for one_icon"]);
    expect([say("one_box", "two_box"), say("one_box", "one_text", "one_icon")]).toEqual(["Click to take a box color for 2 TextDraws", "Click to take a color for 3 TextDraws"]);
    expect(say()).toBe("Click to copy a color");
  });

  it("should be the one color it is taken for, until something else is selected", () => {
    useDocumentStore.getState().select(["one_text", "one_icon"]);
    useSampleStore.getState().aim(toFieldGoal(KIND_COLOR_FIELDS.edge, null));
    expect(describeColorGoal()).toBe("Click to take a background color for one_text");

    useDocumentStore.getState().select(["one_box"]);
    expect(describeColorGoal()).toBe("Click to take a box color for one_box");
  });
});
