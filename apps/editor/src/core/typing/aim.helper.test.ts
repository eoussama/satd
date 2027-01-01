import type { IDocument } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import type { ITypingAim } from "../types/typing.type.ts";

import { EPieceKind } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { beforeEach, describe, expect, it } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { nest } from "../../test/groups.ts";
import { editPiece, putPiece, readSaid, readTextDraw } from "../../test/pieces.ts";
import { toPieceAim, toTextAim } from "./aim.helper.ts";



/**
 * @description
 * Read the document that is on
 *
 * @returns The document
 */
function read(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * Tell where what is typed goes of the one thing there is that is ready-made
 *
 * @param locked - The ids of what is locked
 * @returns Where it goes, or null
 */
function aim(...locked: ReadonlyArray<string>): ITypingAim | null {
  return toPieceAim(read(), read().groups.find(isPiece) as TPieceGroup, new Set(locked));
}

describe("where what is typed on the canvas goes", () => {
  beforeEach(() => {
    useDocumentStore.getState().open(nest("a", "b"));
  });

  it("should be the text of a TextDraw, and leave a document that says so already as it is", () => {
    const { action, name, write } = toTextAim(readTextDraw("a"));
    const typed = write(read(), "Sword");

    expect([name, action]).toEqual(["a", "Edit text"]);
    expect(typed.textdraws.map(({ text }) => text)).toEqual(["Sword", readTextDraw("b").text]);
    expect(write(typed, "Sword")).toBe(typed);
  });

  it("should be what something ready-made is set to, which goes by its name", () => {
    editPiece(EPieceKind.WINDOW);

    const found = aim();

    expect(found).toMatchObject({ name: "window", action: "Edit title", textdraw: { id: "window_title" } });
    useDocumentStore.getState().change("Type", document => found?.write(document, "Shop") ?? document);

    expect(readSaid().values.text).toBe("Shop");
    expect(readTextDraw("window_title")).toMatchObject({ text: "Shop" });
    expect(readTextDraw("window_title").own).toBeUndefined();
    expect(found?.write(read(), "Shop")).toBe(read());
  });

  it("should give a ring that says how full it is a text of its own", () => {
    editPiece(EPieceKind.RADIAL);
    useDocumentStore.getState().change("Type", document => aim()?.write(document, "HP") ?? document);

    expect(readSaid().values).toMatchObject({ "text": "HP", "text-kind": "own", "full": 60 });
    expect(readTextDraw("radial_label").text).toBe("HP");
  });

  it("should give a ring the text it had as it was made as well, where it says another number by now", () => {
    editPiece(EPieceKind.RADIAL, { full: 80 });
    expect(readTextDraw("radial_label").text).toBe("80%");

    useDocumentStore.getState().change("Type", document => aim()?.write(document, "60%") ?? document);
    expect(readTextDraw("radial_label").text).toBe("60%");
    expect(readSaid().values["text-kind"]).toBe("own");
  });

  it("should be nowhere in something ready-made that has no text, or whose words do not go by what it is set to", () => {
    editPiece(EPieceKind.FRAME);
    expect(aim()).toBeNull();

    editPiece(EPieceKind.BUTTON);
    expect(aim("button_fill")).not.toBeNull();
    expect(aim("button_label")).toBeNull();

    const byHand = putPiece(nest(), EPieceKind.BUTTON);

    useDocumentStore.getState().open({ ...byHand, textdraws: byHand.textdraws.map(textdraw => textdraw.id === "button_label" ? { ...textdraw, text: "Mine", own: ["text"] } : textdraw) });
    expect(aim()).toBeNull();
  });
});
