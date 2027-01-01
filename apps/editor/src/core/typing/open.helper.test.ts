import type { TTextDrawInit } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import { invariant } from "@eoussama/core";
import { createTextDraw, EFont, EPieceKind } from "@satd/model";
import { isPiece } from "@satd/prefab";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { editPiece } from "../../test/pieces.ts";
import { recordToasts } from "../../test/toasts.ts";
import { TYPING_PART } from "../consts/part.const.ts";
import { TYPING_HELP_ID } from "../consts/typing.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { EPartFailure } from "../enums/part-failure.enum.ts";
import { PartError } from "../errors/part.error.ts";
import { toPieceAim, toTextAim } from "./aim.helper.ts";
import { canTypeOn, typeOn } from "./open.helper.ts";



let canvas: HTMLElement;

/**
 * @description
 * Add a text to the document and have it typed on the canvas
 *
 * @param text - What it says
 * @returns The field that is there at once
 */
function open(text: string = "Item"): HTMLTextAreaElement {
  const textdraw = createTextDraw({ id: "a", name: "title", text });

  useDocumentStore.getState().change("Add", document => addTextDraw(document, textdraw), null, ["a"]);
  typeOn(toTextAim(textdraw));

  const field = canvas.querySelector("textarea");

  if (field === null) {
    throw new Error("There is no field");
  }

  return field;
}

/**
 * @description
 * Have the field hold something else, as if it were typed
 *
 * @param field - The field
 * @param value - What it holds then
 */
function type(field: HTMLTextAreaElement, value: string): void {
  field.value = value;
  field.dispatchEvent(new InputEvent("input", { bubbles: true }));
}

/**
 * @description
 * Read what the document says by now
 *
 * @returns The text
 */
function readText(): string | undefined {
  return useDocumentStore.getState().history.present.state.textdraws[0]?.text;
}

describe("a text that is gone into on the canvas", () => {
  beforeEach(() => {
    canvas = document.body.appendChild(document.createElement("main"));
    canvas.dataset.slot = "canvas";
    canvas.tabIndex = 0;
  });

  afterEach(() => {
    vi.restoreAllMocks();
    (document.activeElement as HTMLElement | null)?.blur();
    canvas.remove();
  });

  describe("while what shows it is on its way", () => {
    beforeEach(() => {
      vi.spyOn(TYPING_PART, "get").mockReturnValue(null);
    });

    it("should have a field with the focus and all of the text selected at once, which says what it is the text of", () => {
      vi.spyOn(TYPING_PART, "load").mockReturnValue(new Promise(() => {}));

      const field = open("~r~Item~n~shop");

      expect(document.activeElement).toBe(field);
      expect([field.value, field.selectionStart, field.selectionEnd]).toEqual(["~r~Item\nshop", 0, 12]);
      expect(field.getAttribute("aria-label")).toBe("Text of title");
      expect(field.getAttribute("aria-describedby")).toBe(TYPING_HELP_ID);
      // An undo is that of the document until something is typed.
      expect(field.hasAttribute("data-settled")).toBe(true);
      field.dispatchEvent(new InputEvent("input"));
      expect(field.hasAttribute("data-settled")).toBe(false);
    });

    it("should have nothing of a key that asked for it and is still down, until it is let go of or another is pressed", () => {
      vi.spyOn(TYPING_PART, "load").mockReturnValue(new Promise(() => {}));

      const press = (field: HTMLTextAreaElement, key: string, repeat: boolean): boolean => field.dispatchEvent(new KeyboardEvent("keydown", { key, repeat, cancelable: true }));
      const field = open();

      expect([press(field, "Enter", true), press(field, "Enter", true)]).toEqual([false, false]);
      field.dispatchEvent(new KeyboardEvent("keyup", { key: "Enter" }));
      expect([press(field, "Enter", false), press(field, "Enter", true)]).toEqual([true, true]);

      field.remove();

      const next = open();

      expect([press(next, "Enter", true), press(next, "a", false), press(next, "a", true)]).toEqual([false, true, true]);
    });

    it("should have the text say what is typed until then, as one step, and leave it with a key", async () => {
      vi.spyOn(TYPING_PART, "load").mockReturnValue(new Promise(() => {}));

      const field = open();

      const steps = useDocumentStore.getState().history.past.length;

      type(field, "Sword");
      type(field, "Sword\n");
      expect(readText()).toBe("Sword~n~");
      expect(useDocumentStore.getState().history.past).toHaveLength(steps + 1);

      field.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true }));

      expect([readText(), document.activeElement]).toEqual(["Sword~n~", canvas]);
      await vi.waitFor(() => expect(field.isConnected).toBe(false));
    });

    it("should hand the field over with what was typed in it", async () => {
      let arrive: () => void = () => {};
      const beginTyping = vi.fn();

      vi.spyOn(TYPING_PART, "load").mockReturnValue(new Promise((resolve) => {
        arrive = () => resolve([null, { beginTyping } as never]);
      }));

      const field = open();

      type(field, "Sw");
      arrive();
      await vi.waitFor(() => expect(beginTyping).toHaveBeenCalledExactlyOnceWith(expect.objectContaining({ name: "title" }), field, useDocumentStore.getState().history.mergeKey));

      // From then on leaving it is for that to take note of.
      field.blur();
      expect(field.isConnected).toBe(true);
    });

    it("should go on in the properties where it cannot be loaded, and say so", async () => {
      const toasts = recordToasts();

      vi.spyOn(TYPING_PART, "load").mockResolvedValue([new PartError(EPartFailure.UNREACHED), null]);

      const field = open();

      type(field, "Sword");
      await vi.waitFor(() => expect(usePropertiesStore.getState().asked).toBe(EAsk.TEXT));

      expect(readText()).toBe("Sword");
      await vi.waitFor(() => expect(field.isConnected).toBe(false));
      expect(JSON.stringify(toasts)).toContain("Typing on the canvas could not be loaded.");
    });
  });

  describe("something ready-made", () => {
    it("should go on in the field of its text where what shows it cannot be loaded, which a ring has once it says something else than how full it is", async () => {
      vi.spyOn(TYPING_PART, "load").mockResolvedValue([new PartError(EPartFailure.UNREACHED), null]);

      for (const [value, asked] of [[null, null], ["HP", EAsk.TEXT]] as const) {
        editPiece(EPieceKind.RADIAL);

        const { state } = useDocumentStore.getState().history.present;
        const aim = toPieceAim(state, state.groups.find(isPiece) as TPieceGroup, new Set());

        invariant(aim, "The ring has no text");
        typeOn(aim);

        const field = document.activeElement as HTMLTextAreaElement;

        if (value !== null) {
          type(field, value);
        }

        await vi.waitFor(() => expect(field.isConnected).toBe(false));
        expect(usePropertiesStore.getState().asked).toBe(asked);
      }
    });
  });

  describe("once that is there", () => {
    beforeAll(async () => {
      await TYPING_PART.load();
    });

    it("should be typed in from then on", () => {
      open();

      expect(useTypingStore.getState().typed).toMatchObject({ id: "a", text: "Item", start: 0, end: 4 });
    });
  });
});

describe("whether there is anything on the canvas to type into", () => {
  /**
   * @description
   * Add a TextDraw to the document, and ask
   *
   * @param init - What it is
   * @returns True if it is typed on the canvas, false if it is changed in the properties
   */
  function ask(init: Partial<TTextDrawInit>): boolean {
    const textdraw = createTextDraw({ id: "a", name: "a", text: "Item", position: { x: 100, y: 50 }, ...init });

    useDocumentStore.getState().open({ ...useDocumentStore.getState().history.present.state, textdraws: [textdraw] });

    return canTypeOn(textdraw);
  }

  it("should be so for a text that is seen, whatever is wrong with it", () => {
    expect([{}, { text: "50% ~off" }, { useBox: true }, { color: 0xFFFFFF00, outline: 1 }].map(ask)).toEqual([true, true, true, true]);
  });

  it("should be so for one with nothing in it", () => {
    expect(["", "_", "  ", "~r~"].map(text => ask({ text }))).toEqual([true, true, true, true]);
  });

  it("should not be so for a picture", () => {
    expect([{ font: EFont.SPRITE, text: "LD_SPAC:white" }, { font: EFont.PREVIEW }].map(ask)).toEqual([false, false]);
  });

  it("should not be so for one of which nothing shows", () => {
    expect([{ letterSize: { x: 0, y: 1 } }, { letterSize: { x: 1, y: 0 } }, { color: 0xFFFFFF00, outline: 0, shadow: 0 }, { position: { x: -300, y: 50 } }, { text: "*Item" }].map(ask)).toEqual([false, false, false, false, false]);
  });

  it("should not be so for one that is hidden, for one the client does not take, and for one with the end of a line of a script in it", () => {
    ask({});
    useDocumentStore.getState().setHidden(["a"], true);

    expect(canTypeOn(createTextDraw({ id: "a", name: "a", text: "Item" }))).toBe(false);
    expect(ask({ text: "A".repeat(800) })).toBe(false);
    expect(ask({ text: "A\nB" })).toBe(false);
  });
});
