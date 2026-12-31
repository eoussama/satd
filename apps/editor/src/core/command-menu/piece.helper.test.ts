import type { IMenuColor, TMenuControl } from "../types/menu.type.ts";

import { undoLabel } from "@satd/history";
import { EPieceKind } from "@satd/model";
import { describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { editNest } from "../../test/groups.ts";
import { follow, keepPalettes, SHOP } from "../../test/palettes.ts";
import { editPiece, readSaid, readTextDraw } from "../../test/pieces.ts";
import { readTypedValue } from "./control.helper.ts";
import { toPieceControls } from "./piece.helper.ts";
import { listPropertyControls } from "./property.helper.ts";



/**
 * @description
 * Set something to what is typed after its name
 *
 * @param title - What it is called
 * @param text - What is typed
 * @returns What the step is called
 */
function set(title: string, text: string): string | null {
  const control = toPieceControls().find((other: TMenuControl) => other.title === title)!;

  readTypedValue(control, text)[0]?.run?.();

  return undoLabel(useDocumentStore.getState().history);
}

describe("what the command menu sets on something ready-made", () => {
  it("should be its settings in place of what each of its parts has", () => {
    editPiece(EPieceKind.WINDOW);

    expect(listPropertyControls().map(({ title }) => title)).toEqual([
      "Name",
      "Title",
      "Title color",
      "Bar color",
      "Bar height",
      "Color",
      "Corner",
      "Position",
      "Position X",
      "Position Y",
      "Size of the group",
      "Scope",
    ]);
  });

  it("should be nothing for anything else", () => {
    editNest("a", { Card: ["b"] });
    expect(toPieceControls()).toEqual([]);

    useDocumentStore.getState().select([], ["Card"]);
    expect(toPieceControls()).toEqual([]);
    expect(listPropertyControls().some(({ title }) => title === "Font")).toBe(true);
  });

  it("should take a number, a color, a text and a choice as they are typed", () => {
    editPiece(EPieceKind.RADIAL);

    expect([set("Full", "35"), readSaid().values.full]).toEqual(["Change full", 35]);
    expect([set("Full", "350"), readSaid().values.full]).toEqual(["Change full", 100]);
    expect([set("Color", "#FF0000"), readSaid().values.color]).toEqual(["Change color", 0xFF0000FF]);
    expect([set("Dots", "smooth"), readSaid().values.dots]).toEqual(["Change dots", "smooth"]);
    expect([set("Dots", "12"), readSaid().values.dots]).toEqual(["Change dots", 12]);
    expect([set("Text in the middle", "own"), readSaid().values["text-kind"]]).toEqual(["Change text", "own"]);
    expect([set("Own text", "Fuel"), readSaid().values.text]).toEqual(["Edit text", "Fuel"]);
  });

  it("should have a color follow one of a palette by its name, and show what it would be without keeping it", () => {
    keepPalettes(SHOP);
    editPiece(EPieceKind.BAR);

    expect([set("Background", "gold 50%"), readSaid().named, readSaid().values.background]).toEqual(["Change background", { background: follow("gold", 0x80) }, 0xF2C14E80]);

    const control = toPieceControls().find(({ title }) => title === "Background")! as IMenuColor;
    const putBack = control.trial!();

    control.following?.show(follow("ink"));
    expect([readTextDraw("bar_back").color, control.read(), control.following?.read()]).toEqual([0x10141FFF, 0xF2C14E80, follow("gold", 0x80)]);
    putBack();
    expect([readTextDraw("bar_back").color, useDocumentStore.getState().history.past.length]).toEqual([0xF2C14E80, 1]);
  });

  it("should tell why nothing can be set while all of it is locked", () => {
    editPiece(EPieceKind.FRAME);
    expect(toPieceControls().map(({ problem }) => problem?.())).toEqual([null, null]);

    useDocumentStore.setState({ locked: new Set(useDocumentStore.getState().selection) });
    expect(toPieceControls().map(({ problem }) => problem?.())).toEqual(["It is locked", "It is locked"]);
  });
});
