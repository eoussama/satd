import type { ITextDraw } from "@satd/model";

import type { ITestStage } from "../../test/pointer.ts";

import { undoLabel } from "@satd/history";
import { createTextDraw, EFont, EPieceKind, EScope, groupMembers } from "@satd/model";
import { EAxis } from "@satd/snap";
import { screenToWorld } from "@satd/viewport";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { nest } from "../../test/groups.ts";
import { layGuides } from "../../test/guides.ts";
import { putPiece } from "../../test/pieces.ts";
import { addSprite, key, mountStage } from "../../test/pointer.ts";
import { editCopies, knowPrefabs, revisePrefab } from "../../test/prefabs.ts";
import { makeCard, readGiven } from "../../test/settings.ts";
import { runCommand } from "../commands/command.helper.ts";
import { TYPING_PART } from "../consts/part.const.ts";
import { SECOND_CLICK_TIME } from "../consts/stage.const.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { ESnapTarget } from "../enums/snap-target.enum.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { ETextDrawKind } from "../enums/textdraw-kind.enum.ts";
import { EViewOption } from "../enums/view-option.enum.ts";
import { getSelectedUnits, toGroupUnit, toTextDrawUnit } from "../group/unit.helper.ts";
import { readGuideList } from "../guide/change.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { watchAltKey } from "../utils/alt-key.ts";



let stage: ITestStage;

/**
 * @description
 * Read what is selected
 *
 * @returns The ids, in the order they were selected
 */
function selected(): ReadonlyArray<string> {
  return useDocumentStore.getState().selection;
}

/**
 * @description
 * Read the TextDraws of the document
 *
 * @returns The TextDraws, in the order of the document
 */
function textdraws(): ReadonlyArray<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws;
}

/**
 * @description
 * Read where a TextDraw is
 *
 * @param id - The id of the TextDraw
 * @returns Its position
 */
function position(id: string): ITextDraw["position"] | undefined {
  return textdraws().find(textdraw => textdraw.id === id)?.position;
}

/**
 * @description
 * Count the steps the history can undo
 *
 * @returns How many there are
 */
function steps(): number {
  return useDocumentStore.getState().history.past.length;
}

/**
 * @description
 * Have the stage be the canvas of the page, which a text is typed on
 */
function beCanvas(): void {
  stage.container.dataset.slot = "canvas";
  stage.container.tabIndex = 0;
}

/**
 * @description
 * Read which text is typed right on the canvas
 *
 * @returns The id of the TextDraw, or nothing while none is
 */
function typedOn(): string | undefined {
  return useTypingStore.getState().typed?.id;
}

describe("the pointer on the canvas", () => {
  // Two sprites of 100 by 100, far enough apart that neither catches on the other, and one that lies over the corner of the second.
  beforeEach(() => {
    stage = mountStage();
    addSprite("a", 100, 100);
    addSprite("b", 300, 210);
    addSprite("over", 350, 260);
    useDocumentStore.getState().select([]);
    useViewStore.getState().toggleOption(EViewOption.SNAPPING);
  });

  afterEach(() => {
    stage.dispose();
  });

  describe("a click", () => {
    it("should select the TextDraw under it, in place of what was selected", () => {
      stage.click(150, 150);

      expect(selected()).toEqual(["a"]);

      stage.click(320, 230);

      expect(selected()).toEqual(["b"]);
      expect(steps()).toBe(3);
    });

    it("should select the one the game draws over the others, a player's own over a global one", () => {
      stage.click(380, 290);

      expect(selected()).toEqual(["over"]);

      useDocumentStore.getState().change("Scope", document => ({ ...document, textdraws: document.textdraws.map(textdraw => textdraw.id === "b" ? { ...textdraw, scope: EScope.PLAYER } : textdraw) }));
      useDocumentStore.getState().select([]);
      stage.click(380, 290);

      expect(selected()).toEqual(["b"]);
    });

    it("should select nothing on nothing", () => {
      stage.click(150, 150);
      stage.click(600, 50);

      expect(selected()).toEqual([]);
    });

    it("should pass through a locked TextDraw, and not find a hidden one", () => {
      useDocumentStore.getState().setLocked(["over"], true);
      stage.click(380, 290);

      expect(selected()).toEqual(["b"]);

      useDocumentStore.getState().setHidden(["b"], true);
      stage.click(380, 290);

      expect(selected()).toEqual([]);
    });

    it("should add to what is selected and take out of it with Shift, Control or Command", () => {
      for (const held of [{ shiftKey: true }, { ctrlKey: true }, { metaKey: true }]) {
        useDocumentStore.getState().select(["a"]);
        stage.click(320, 230, held);

        expect(selected()).toEqual(["a", "b"]);

        stage.click(150, 150, held);

        expect(selected()).toEqual(["b"]);

        stage.click(600, 50, held);

        expect(selected()).toEqual(["b"]);
      }
    });

    it("should select alone one of several that are selected", () => {
      useDocumentStore.getState().select(["a", "b"]);
      stage.click(150, 150);

      expect(selected()).toEqual(["a"]);
    });

    it("should reach the TextDraw below on a second click in the same place, and the one on top again after the last", () => {
      stage.click(380, 290);
      stage.click(381, 290);

      expect(selected()).toEqual(["b"]);

      stage.click(381, 290);

      expect(selected()).toEqual(["over"]);
    });

    it("should select the one on top when the click before it was elsewhere", () => {
      stage.click(380, 290);
      stage.click(380, 290);
      stage.click(365, 280);

      expect(selected()).toEqual(["over"]);
    });

    it("should select the one on top again when something was done since the click before, though it was undone", () => {
      stage.click(380, 290);
      stage.drag([380, 290], [400, 300]);
      useDocumentStore.getState().undo();
      stage.click(380, 290);

      expect(selected()).toEqual(["over"]);

      stage.click(380, 290);

      expect(selected()).toEqual(["b"]);
    });

    describe("where the last one was", () => {
      beforeEach(() => stage.click(380, 290, { time: 1000 }));

      it("should reach the TextDraw below while the first one is still in mind, and not after a while", () => {
        stage.click(380, 290, { time: 1000 + SECOND_CLICK_TIME });

        expect(selected()).toEqual(["b"]);

        stage.click(380, 290, { time: 60_000 });

        expect(selected()).toEqual(["over"]);
      });

      it("should be a first one after a press anywhere else, though it changed nothing", () => {
        const field = document.body.appendChild(document.createElement("input"));

        field.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true }));
        field.remove();
        stage.click(380, 290, { time: 1500 });

        expect(selected()).toEqual(["over"]);
      });

      it("should be a first one after a key, and a second one with Shift let go of", () => {
        key("keydown", "Shift");
        key("keyup", "Shift");
        stage.click(380, 290, { time: 1500 });

        expect(selected()).toEqual(["b"]);

        stage.click(380, 290, { time: 1800 });
        key("keydown", "c", { ctrlKey: true });
        stage.click(380, 290, { time: 2000 });

        expect(selected()).toEqual(["over"]);
      });

      it("should be a first one after a pan or a zoom that came back, another window, or a drag that did nothing", () => {
        const between = [
          () => {
            useViewStore.getState().panBy({ x: 10, y: 0 });
            useViewStore.getState().panBy({ x: -10, y: 0 });
          },
          () => window.dispatchEvent(new Event("blur")),
          () => {
            stage.pointer("pointerdown", 380, 290);
            stage.pointer("pointermove", 400, 290);
            stage.pointer("pointermove", 380, 290);
            stage.pointer("pointerup", 380, 290);
          },
        ];

        for (const happen of between) {
          happen();
          stage.click(380, 290, { time: 1500 });

          expect(selected()).toEqual(["over"]);
        }
      });

      it("should be a first one once something else is there", () => {
        useDocumentStore.getState().setHidden(["b"], true);
        stage.click(380, 290, { time: 1500 });

        expect(selected()).toEqual(["over"]);
      });

      it("should leave the one it reached to be dragged, however long after", () => {
        stage.click(380, 290, { time: 1500 });
        stage.pointer("pointerdown", 380, 290, { time: 90_000 });
        stage.pointer("pointermove", 390, 290);
        stage.pointer("pointerup", 390, 290);

        expect(selected()).toEqual(["b"]);
        expect(position("b")?.x).toBe(310);
        expect(position("over")?.x).toBe(350);
      });
    });

    it("should do nothing with another button, or on a ruler", () => {
      stage.click(150, 150, { button: 2 });

      expect(selected()).toEqual([]);

      useViewStore.getState().toggleOption(EViewOption.RULERS);
      useViewStore.setState({ camera: { x: 100, y: 100, zoom: 1 } });
      stage.click(10, 50);

      expect(selected()).toEqual([]);
    });

    it("should have what is typed in a field go to the TextDraw it was typed for", () => {
      const field = document.body.appendChild(document.createElement("input"));
      const seen: Array<ReadonlyArray<string>> = [];

      useDocumentStore.getState().select(["b"]);
      field.addEventListener("blur", () => seen.push(selected()));
      field.focus();
      stage.click(150, 150);

      expect(seen).toEqual([["b"]]);
      expect(selected()).toEqual(["a"]);
      // The field hears that the canvas has the keys from then on, and not that nothing has them.
      expect(document.activeElement).toBe(stage.container);
      field.remove();
    });
  });

  describe("a double click", () => {
    beforeEach(async () => {
      await TYPING_PART.load();
      beCanvas();
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "text", name: "text", text: "Wasted", position: { x: 100, y: 320 }, letterSize: { x: 1, y: 4 } })));
      useDocumentStore.getState().select([]);
    });

    it("should go into the text it is on", () => {
      stage.click(130, 340);
      stage.click(130, 340, { detail: 2 });

      expect(selected()).toEqual(["text"]);
      expect(typedOn()).toBe("text");
    });

    it("should be two taps of a finger too, which Firefox counts one by one", () => {
      const tap = (time: number): void => stage.click(130, 340, { pointerType: "touch", detail: 1, time });

      tap(1000);
      tap(1900);
      expect(typedOn()).toBeUndefined();

      useDocumentStore.getState().select([]);
      tap(5000);
      tap(5300);
      expect(typedOn()).toBe("text");
    });

    it("should edit the text that was selected, though its first click reached what lies below", () => {
      addSprite("under", 90, 300);
      useDocumentStore.getState().change("Reorder", document => ({ ...document, textdraws: document.textdraws.toSorted((one, other) => Number(one.id === "text") - Number(other.id === "text")) }));
      stage.click(130, 340);
      stage.click(130, 340);

      expect(selected()).toEqual(["under"]);

      useDocumentStore.getState().select([]);
      stage.click(130, 340);
      stage.click(130, 340, { detail: 1 });
      stage.click(130, 340, { detail: 2 });

      expect(selected()).toEqual(["text"]);
      expect(typedOn()).toBe("text");
    });

    it("should edit the text that was reached under another, however long after", () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "cover", name: "cover", text: "Wasted", position: { x: 90, y: 310 }, letterSize: { x: 1.2, y: 5 } })));
      stage.click(130, 340, { time: 1000 });
      stage.click(130, 340, { time: 2000 });
      stage.click(130, 340, { time: 90_000 });
      stage.click(130, 340, { detail: 2, time: 90_200 });

      expect(selected()).toEqual(["text"]);
      expect(typedOn()).toBe("text");
    });

    it("should leave hold of a text that was reached under another, for a drag to move", () => {
      // The game paints text over every sprite, so it takes another text to cover one.
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "cover", name: "cover", text: "Wasted", position: { x: 90, y: 310 }, letterSize: { x: 1.2, y: 5 } })));
      stage.click(130, 340);
      stage.click(130, 340);

      expect(selected()).toEqual(["text"]);

      stage.click(130, 340, { detail: 1 });
      stage.click(130, 340, { detail: 2 });
      (document.activeElement as HTMLElement).blur();
      stage.drag([140, 345], [150, 345]);

      expect(position("text")?.x).toBe(110);
      expect(position("cover")?.x).toBe(90);
    });

    it("should ask for what changes the TextDraw, by what it is", () => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "box", name: "box", text: "_", useBox: true, position: { x: 500, y: 100 }, letterSize: { x: 0, y: 10 }, textSize: { x: 600, y: 0 } })));
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "model", name: "model", font: EFont.PREVIEW, position: { x: 500, y: 300 }, textSize: { x: 100, y: 100 } })));

      for (const [x, y, id, what] of [[380, 290, "over", EAsk.SPRITE], [550, 150, "box", EAsk.BOX_COLOR], [550, 350, "model", EAsk.MODEL]] as const) {
        usePropertiesStore.getState().answer();
        stage.click(x, y);
        stage.click(x, y, { detail: 2 });

        expect(selected()).toEqual([id]);
        expect(usePropertiesStore.getState().asked).toBe(what);
      }
    });

    it("should be two taps on a handle as well, which a finger reaches from far off", () => {
      const tap = (time: number): void => stage.click(104, 324, { pointerType: "touch", detail: 1, time });

      useDocumentStore.getState().select(["text"]);
      tap(1000);

      expect(selected()).toEqual(["text"]);
      expect(typedOn()).toBeUndefined();

      tap(1200);

      expect(typedOn()).toBe("text");
    });

    it("should have a press in the text put the caret there, and one elsewhere end the typing and do what it does", () => {
      stage.click(130, 340);
      stage.click(130, 340, { detail: 2 });
      stage.pointer("pointermove", 101, 340);

      expect(useToolStore.getState().cursor).toBe("text");
      expect(useHoverStore.getState().id).toBeNull();

      stage.drag([101, 340], [160, 360]);

      expect(useTypingStore.getState().typed?.start).toBe(0);
      expect(position("text")).toEqual({ x: 100, y: 320 });

      stage.click(150, 150);

      expect(typedOn()).toBeUndefined();
      expect(selected()).toEqual(["a"]);
      expect(useToolStore.getState().cursor).toBe("move");
    });

    it("should find no handle beside the text that is typed, where none shows: a press there is for what is there", () => {
      /**
       * @description
       * Check if the pointer is on a handle at a place in the middle of the height of the text
       *
       * @param x - The place, across
       * @returns True if it is, false otherwise
       */
      const isOnHandle = (x: number): boolean => {
        stage.pointer("pointermove", x, 340);

        return useToolStore.getState().cursor.endsWith("-resize");
      };

      stage.click(130, 340);

      const beside = Array.from({ length: 300 }, (_, index) => 150 + index).findLast(isOnHandle);

      expect(beside).toBeDefined();
      stage.click(130, 340);
      stage.click(130, 340, { detail: 2 });
      expect(typedOn()).toBe("text");
      expect(isOnHandle(beside!)).toBe(false);

      stage.click(beside!, 340);

      expect(typedOn()).toBeUndefined();
      expect(selected()).toEqual([]);
    });

    it("should let go of what a finger selects in the text as a second one goes down", () => {
      stage.click(130, 340);
      stage.click(130, 340, { detail: 2 });
      stage.pointer("pointerdown", 101, 340, { pointerType: "touch", pointerId: 7 });
      stage.pointer("pointerdown", 300, 300, { pointerType: "touch", pointerId: 8 });
      stage.pointer("pointermove", 200, 340, { pointerType: "touch", pointerId: 7 });

      expect(useTypingStore.getState().typed?.end).toBe(0);
    });

    it("should measure nothing with Alt held for as long as one types", () => {
      stage.click(130, 340);
      stage.click(130, 340, { detail: 2 });
      stage.pointer("pointermove", 150, 150, { altKey: true });

      expect(useToolStore.getState().isMeasuring).toBe(false);

      (document.activeElement as HTMLElement).blur();
      stage.pointer("pointermove", 152, 150, { altKey: true });

      expect(useToolStore.getState().isMeasuring).toBe(true);
    });

    it("should reach the TextDraw below with a second click that is slower than a double click", () => {
      stage.click(380, 290);
      stage.click(380, 290, { detail: 1 });

      expect(selected()).toEqual(["b"]);
      expect(usePropertiesStore.getState().asked).toBeNull();
    });
  });

  describe("a group", () => {
    // What is in Pair is "b" and "over", and Pair is in Outer.
    beforeEach(() => {
      const { change, select } = useDocumentStore.getState();

      change("Group", document => groupMembers(document, { groups: [], textdraws: ["b", "over"] }, { id: "Pair", name: "Pair" }));
      change("Group", document => groupMembers(document, { groups: ["Pair"], textdraws: [] }, { id: "Outer", name: "Outer" }));
      select([]);
    });

    it("should be clicked as one, and gone into with a double click, a level each time, before one edits what is reached", () => {
      stage.click(320, 230, { detail: 1 });

      expect(getSelectedUnits()).toEqual([toGroupUnit("Outer")]);

      stage.click(320, 230, { detail: 2 });

      expect(getSelectedUnits()).toEqual([toGroupUnit("Pair")]);

      stage.click(320, 230, { detail: 1 });
      stage.click(320, 230, { detail: 2 });

      expect(getSelectedUnits()).toEqual([toTextDrawUnit("b")]);
      expect(usePropertiesStore.getState().asked).toBeNull();

      stage.click(320, 230, { detail: 1 });
      stage.click(320, 230, { detail: 2 });

      expect(getSelectedUnits()).toEqual([toTextDrawUnit("b")]);
      expect(usePropertiesStore.getState().asked).not.toBeNull();
    });

    it("should give a TextDraw in it to a click with Control or Command, in place of what is selected, and beside it with Shift too", () => {
      for (const held of [{ ctrlKey: true }, { metaKey: true }]) {
        useDocumentStore.getState().select(["a"]);
        stage.click(320, 230, held);

        expect(getSelectedUnits()).toEqual([toTextDrawUnit("b")]);

        useDocumentStore.getState().select(["a"]);
        stage.click(320, 230, { ...held, shiftKey: true });

        expect(getSelectedUnits()).toEqual([toTextDrawUnit("a"), toTextDrawUnit("b")]);
      }
    });
  });

  describe("something ready-made", () => {
    // A button of 80 by 24 in the free part at the bottom, whose words are around its middle.
    const WORDS = [140, 412] as const;
    const GROUND = [110, 412] as const;

    beforeEach(async () => {
      await TYPING_PART.load();
      beCanvas();
      useDocumentStore.getState().change("Put", document => putPiece(document, EPieceKind.BUTTON, {}, { x: 100, y: 400 }));
      useDocumentStore.getState().select([]);
    });

    it("should have its words typed into with a double click right on them, and stay selected as one", () => {
      stage.click(...WORDS, { detail: 1 });
      expect(getSelectedUnits()).toEqual([toGroupUnit("button")]);

      stage.click(...WORDS, { detail: 2 });
      expect(typedOn()).toBe("button_label");
      expect(getSelectedUnits()).toEqual([toGroupUnit("button")]);
      expect(usePropertiesStore.getState().asked).toBeNull();
    });

    it("should be gone into with a double click anywhere else in it, as any group", () => {
      stage.click(...GROUND, { detail: 1 });
      stage.click(...GROUND, { detail: 2 });

      expect(typedOn()).toBeUndefined();
      expect(getSelectedUnits()).toEqual([toTextDrawUnit(selected()[0] ?? "")]);
      expect(selected()).not.toEqual(["button_label"]);
    });

    it("should have its words gone into as a text of their own once it was gone into", () => {
      useDocumentStore.getState().select(["button_fill"]);
      stage.click(...WORDS, { detail: 1 });
      expect(getSelectedUnits()).toEqual([toTextDrawUnit("button_label")]);

      stage.click(...WORDS, { detail: 2 });
      expect(typedOn()).toBe("button_label");
      expect(getSelectedUnits()).toEqual([toTextDrawUnit("button_label")]);
    });

    it("should be taken out of a group around it with the first double click, and have its words typed into with the next", () => {
      useDocumentStore.getState().change("Group", document => groupMembers(document, { textdraws: ["a"], groups: ["button"] }, { id: "card", name: "card" }));
      stage.click(...WORDS, { detail: 1 });
      stage.click(...WORDS, { detail: 2 });
      expect([getSelectedUnits(), typedOn()]).toEqual([[toGroupUnit("button")], undefined]);

      stage.click(...WORDS, { detail: 1 });
      stage.click(...WORDS, { detail: 2 });
      expect([getSelectedUnits(), typedOn()]).toEqual([[toGroupUnit("button")], "button_label"]);
    });

    it("should have words that were changed by hand typed into at once as well, as the text of the TextDraw that has them", () => {
      const { state } = useDocumentStore.getState().history.present;

      useDocumentStore.getState().open({ ...state, textdraws: state.textdraws.map(textdraw => textdraw.id === "button_label" ? { ...textdraw, text: "Mine", own: ["text"] } : textdraw) });
      stage.click(...WORDS, { detail: 1 });
      stage.click(...WORDS, { detail: 2 });

      expect(typedOn()).toBe("button_label");
      expect(getSelectedUnits()).toEqual([toTextDrawUnit("button_label")]);
    });

    it("should be gone into where its words are a number nobody can see", () => {
      useDocumentStore.getState().change("Put", document => putPiece(document, EPieceKind.RADIAL, { "text-color": 0xFFFFFF00 }, { x: 500, y: 300 }, { x: 80, y: 80 }));
      stage.click(540, 340, { detail: 1 });
      stage.click(540, 340, { detail: 2 });

      expect(typedOn()).toBeUndefined();
      expect(getSelectedUnits()).toEqual([toTextDrawUnit(selected()[0] ?? "")]);
    });
  });

  describe("a copy of a prefab", () => {
    // The card stands alone. Its name and its price take settings, and the words of its button take none.
    const [NAME, PRICE, BUY] = [[212, 106], [212, 118], [237, 149]] as const;

    beforeEach(async () => {
      await TYPING_PART.load();
      beCanvas();
      knowPrefabs(makeCard());
      editCopies(nest(), makeCard(), 0);
    });

    it("should have a text that takes a setting typed into with a double click right on it, as what the copy is given, and stay selected as one", () => {
      stage.click(...NAME, { detail: 1 });
      expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);

      stage.click(...NAME, { detail: 2 });
      expect(typedOn()).toBe("title");
      expect(getSelectedUnits()).toEqual([toGroupUnit("Card")]);

      const field = document.activeElement as HTMLTextAreaElement;

      field.value = "Rifle";
      field.dispatchEvent(new InputEvent("input", { inputType: "insertText", bubbles: true }));
      expect(readGiven("Card", "name")).toBe("Rifle");
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Change Name");
    });

    it("should be gone into where its text takes no setting, and where the copy is not as the prefab is by now", () => {
      stage.click(...BUY, { detail: 1 });
      stage.click(...BUY, { detail: 2 });
      expect([getSelectedUnits(), typedOn()]).toEqual([[toGroupUnit("button")], undefined]);

      useDocumentStore.getState().select([]);
      knowPrefabs(revisePrefab(makeCard(), "price", { text: "$900" }));
      stage.click(...NAME, { detail: 1 });
      stage.click(...NAME, { detail: 2 });
      expect([getSelectedUnits(), typedOn()]).toEqual([[toTextDrawUnit("title")], undefined]);
    });

    it("should have a text that was changed by hand typed into as the text of the TextDraw that has it, and one that is locked left alone", () => {
      const { state } = useDocumentStore.getState().history.present;

      useDocumentStore.getState().open({ ...state, textdraws: state.textdraws.map(textdraw => textdraw.id === "price" ? { ...textdraw, text: "Mine", own: ["text"] } : textdraw) });
      stage.click(...PRICE, { detail: 1 });
      stage.click(...PRICE, { detail: 2 });
      expect([getSelectedUnits(), typedOn()]).toEqual([[toTextDrawUnit("price")], "price"]);

      (document.activeElement as HTMLElement).blur();
      useDocumentStore.getState().select([]);
      useDocumentStore.getState().setLocked(["title"], true);
      stage.click(...NAME, { detail: 1 });
      stage.click(...NAME, { detail: 2 });
      expect(typedOn()).toBeUndefined();
    });
  });

  describe("a drag of a TextDraw", () => {
    it("should move it as one step, with what is typed about it, and select it", () => {
      stage.drag([150, 150], [173, 141]);

      expect(position("a")).toEqual({ x: 123, y: 91 });
      expect(selected()).toEqual(["a"]);
      expect(steps()).toBe(4);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Move");

      useDocumentStore.getState().undo();

      expect(position("a")).toEqual({ x: 100, y: 100 });
      expect(selected()).toEqual(["a"]);
    });

    it("should move everything that is selected when it begins on one of them", () => {
      useDocumentStore.getState().select(["a", "b"]);
      stage.drag([150, 150], [160, 170]);

      expect([position("a"), position("b"), position("over")]).toEqual([{ x: 110, y: 120 }, { x: 310, y: 230 }, { x: 350, y: 260 }]);
      expect(selected()).toEqual(["a", "b"]);
    });

    it("should leave what is locked where it is, and take what is hidden along", () => {
      useDocumentStore.getState().select(["a", "b", "over"]);
      useDocumentStore.getState().setLocked(["b"], true);
      useDocumentStore.getState().setHidden(["over"], true);
      stage.drag([150, 150], [160, 150]);

      expect([position("a")?.x, position("b")?.x, position("over")?.x]).toEqual([110, 300, 360]);
    });

    it("should not begin with a hand that trembles", () => {
      stage.drag([150, 150], [152, 151]);

      expect(position("a")).toEqual({ x: 100, y: 100 });
      expect(steps()).toBe(3);
    });

    it("should move the one a click reached under another", () => {
      stage.click(380, 290);
      stage.click(380, 290);
      stage.drag([370, 300], [380, 300]);

      expect(position("b")).toEqual({ x: 310, y: 210 });
      expect(position("over")).toEqual({ x: 350, y: 260 });
    });

    it("should move the one on top again once something else was selected since a click reached the one below", () => {
      stage.click(380, 290);
      stage.click(380, 290);

      expect(selected()).toEqual(["b"]);

      useDocumentStore.getState().select([]);
      useDocumentStore.getState().select(["b"]);
      stage.drag([370, 300], [380, 300]);

      expect(position("b")).toEqual({ x: 300, y: 210 });
      expect(position("over")).toEqual({ x: 360, y: 260 });
    });

    it("should move the one on top of what is selected, also when a click on that one is what selected it", () => {
      stage.click(320, 230);
      stage.drag([370, 280], [380, 280]);

      expect(position("b")).toEqual({ x: 300, y: 210 });
      expect(position("over")).toEqual({ x: 360, y: 260 });
      expect(selected()).toEqual(["over"]);
    });

    it("should keep to one axis while Shift is held, from the moment it is", () => {
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 190, 170);

      expect(position("a")).toEqual({ x: 140, y: 120 });

      key("keydown", "Shift");

      expect(position("a")).toEqual({ x: 140, y: 100 });

      key("keyup", "Shift");

      expect(position("a")).toEqual({ x: 140, y: 120 });

      stage.pointer("pointerup", 190, 170);
    });

    it("should take Shift for let go of when the window loses the keyboard, whose release it would not hear", () => {
      stage.pointer("pointerdown", 150, 150, { shiftKey: true });
      stage.pointer("pointermove", 190, 170, { shiftKey: true });

      expect(position("a")).toEqual({ x: 140, y: 100 });

      window.dispatchEvent(new Event("blur"));

      expect(position("a")).toEqual({ x: 140, y: 120 });

      stage.pointer("pointerup", 190, 170);
    });

    it("should drag a copy while Alt is held, which is what is selected then", () => {
      stage.drag([150, 150], [190, 150], { altKey: true });

      const [first, copy] = textdraws();

      expect(textdraws()).toHaveLength(4);
      expect(first?.position).toEqual({ x: 100, y: 100 });
      expect(copy).toMatchObject({ name: "a2", position: { x: 140, y: 100 } });
      expect(selected()).toEqual([copy?.id]);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Duplicate");
      expect(steps()).toBe(4);
    });

    it("should copy none of what is hidden, a copy of which would show up from nowhere", () => {
      useDocumentStore.getState().select(["a", "b"]);
      useDocumentStore.getState().setHidden(["b"], true);
      stage.drag([150, 150], [190, 150], { altKey: true });

      expect(textdraws().map(textdraw => textdraw.name)).toEqual(["a", "a2", "b", "over"]);
    });

    it("should have the next copy go as far again once it is duplicated", () => {
      stage.drag([150, 150], [190, 160], { altKey: true });
      runCommand(ECommand.DUPLICATE);
      runCommand(ECommand.DUPLICATE);

      expect(textdraws().slice(0, 4).map(textdraw => textdraw.position)).toEqual([{ x: 100, y: 100 }, { x: 140, y: 110 }, { x: 180, y: 120 }, { x: 220, y: 130 }]);
    });

    it("should change its mind with Alt in the middle, and make no more than one copy", () => {
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 190, 150);
      key("keydown", "Alt");
      key("keyup", "Alt");

      expect(textdraws()).toHaveLength(3);
      expect(position("a")?.x).toBe(140);
      expect(selected()).toEqual(["a"]);

      key("keydown", "Alt");
      stage.pointer("pointermove", 200, 150, { altKey: true });
      stage.pointer("pointerup", 200, 150, { altKey: true });

      expect(textdraws().map(textdraw => textdraw.position.x)).toEqual([100, 150, 300, 350]);
      expect(steps()).toBe(4);
    });

    it("should leave no copy right over the original, where nobody would know of it", () => {
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 190, 150, { altKey: true });
      stage.pointer("pointermove", 150, 150, { altKey: true });
      stage.pointer("pointerup", 150, 150, { altKey: true });

      expect(textdraws()).toHaveLength(3);
      expect(selected()).toEqual(["a"]);
    });

    it("should be given up on Escape, and leave everything as it was before the press", () => {
      useDocumentStore.getState().select(["b"]);

      const { history } = useDocumentStore.getState();

      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 190, 170);

      expect(key("keydown", "Escape").defaultPrevented).toBe(true);
      expect(useDocumentStore.getState().history).toBe(history);
      expect(selected()).toEqual(["b"]);

      stage.pointer("pointermove", 250, 170);
      stage.pointer("pointerup", 250, 170);
      stage.pointer("click", 250, 170, { detail: 1 });

      expect(useDocumentStore.getState().history).toBe(history);
      expect(selected()).toEqual(["b"]);
      expect(useToolStore.getState().drag).toBeNull();
    });

    it("should be given up when the browser takes the pointer away", () => {
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 190, 170);
      stage.pointer("pointercancel", 190, 170);

      expect(position("a")).toEqual({ x: 100, y: 100 });
    });

    it("should take hold of the pointer again when the stage loses it with the button still down", () => {
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 190, 170);
      vi.mocked(stage.container.setPointerCapture).mockClear();
      stage.pointer("lostpointercapture", 190, 170, { buttons: 1 });

      expect(stage.container.setPointerCapture).toHaveBeenCalledExactlyOnceWith(1);

      stage.pointer("pointermove", 200, 170);
      stage.pointer("pointerup", 200, 170);

      expect(position("a")).toEqual({ x: 150, y: 120 });
    });

    it("should end where it is when the stage loses the pointer with the button up", () => {
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 190, 170);
      stage.pointer("lostpointercapture", 190, 170, { buttons: 0 });

      expect(position("a")).toEqual({ x: 140, y: 120 });
      expect(useDocumentStore.getState().history.gesture).toBeNull();
      expect(useToolStore.getState().held).toBeNull();
    });

    it("should go on when another button is pressed in the middle of it, and open no menu", () => {
      const heard = vi.fn((event: Event) => event.defaultPrevented);

      window.addEventListener("contextmenu", heard);
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("contextmenu", 150, 150, { button: 2 });
      stage.pointer("pointermove", 190, 170);
      stage.pointer("contextmenu", 190, 170, { button: 2 });

      expect(heard).not.toHaveBeenCalled();

      stage.pointer("pointermove", 200, 170);
      stage.pointer("pointerup", 200, 170);

      expect(position("a")).toEqual({ x: 150, y: 120 });

      stage.pointer("contextmenu", 200, 170, { button: 2 });
      window.removeEventListener("contextmenu", heard);

      expect(heard).toHaveBeenCalledOnce();
    });

    it("should keep every other key from doing anything while it goes on", () => {
      const heard = vi.fn();

      window.addEventListener("keydown", heard);
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 190, 170);
      key("keydown", "Delete");
      stage.pointer("pointerup", 190, 170);

      expect(heard).not.toHaveBeenCalled();

      key("keydown", "Delete");
      window.removeEventListener("keydown", heard);

      expect(heard).toHaveBeenCalledOnce();
    });

    it("should stay under the pointer when the camera moves in the middle of it", () => {
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 170, 150);
      useViewStore.getState().panBy({ x: -30, y: 0 });

      expect(position("a")).toEqual({ x: 150, y: 100 });

      stage.pointer("pointerup", 170, 150);
    });

    it("should pan the canvas while it is held past the edge of the stage, and stay under the pointer", async () => {
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 500, 150);
      stage.pointer("pointermove", 1040, 150);
      await vi.waitFor(() => expect(useViewStore.getState().camera.x).toBeGreaterThan(20));

      const { camera } = useViewStore.getState();

      // It was taken hold of 50 units in from its corner, and rounded to a whole one since.
      expect(Math.abs((textdraws()[0]?.position.x ?? 0) - (1040 + camera.x - 50))).toBeLessThanOrEqual(6);

      stage.pointer("pointerup", 1040, 150);

      const { x } = useViewStore.getState().camera;

      await new Promise(resolve => setTimeout(resolve, 60));

      expect(useViewStore.getState().camera.x).toBe(x);
    });

    it("should have the panels stay with the document as it was until it ends", () => {
      const { textdraws } = useDocumentStore.getState().history.present.state;

      stage.pointer("pointerdown", 150, 150);

      expect(useToolStore.getState().held).toBeNull();

      stage.pointer("pointermove", 200, 150, { altKey: true });

      expect(useToolStore.getState().held?.history.present.state.textdraws).toBe(textdraws);
      expect(useToolStore.getState().held?.selection).toEqual(["a"]);

      stage.pointer("pointerup", 200, 150);

      expect(useToolStore.getState().held).toBeNull();
    });

    it("should tell where it is, and how far several went", () => {
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 170, 140);

      expect(useToolStore.getState().drag?.readout).toBe("X 120  Y 90");

      stage.pointer("pointerup", 170, 140);

      expect(useToolStore.getState().drag).toBeNull();

      useDocumentStore.getState().select(["a", "b"]);
      stage.pointer("pointerdown", 170, 140);
      stage.pointer("pointermove", 180, 130);

      expect(useToolStore.getState().drag?.readout).toBe("X +10  Y -10");

      stage.pointer("pointerup", 180, 130);
    });
  });

  describe("snapping and rounding", () => {
    beforeEach(() => {
      useViewStore.getState().toggleOption(EViewOption.SNAPPING);
    });

    it("should catch on another TextDraw from as far as the settings say, and draw what it caught on", () => {
      // The left of the second is at 300: at 295 the first is five pixels away from it.
      stage.pointer("pointerdown", 150, 130);
      stage.pointer("pointermove", 345, 110);

      expect(position("a")?.x).toBe(300);
      expect(useToolStore.getState().drag?.guides?.lines.some(line => line.position === 300)).toBe(true);

      useSettingsStore.getState().setCanvas({ snapThreshold: 3 });
      stage.pointer("pointermove", 345, 111);

      expect(position("a")?.x).toBe(295);

      stage.pointer("pointerup", 345, 111);
    });

    it("should not catch on what the settings turn off, at once", () => {
      const { snapTargets } = useSettingsStore.getState().settings.canvas;

      stage.pointer("pointerdown", 150, 130);
      stage.pointer("pointermove", 345, 110);
      useSettingsStore.getState().setCanvas({ snapTargets: { ...snapTargets, [ESnapTarget.TEXTDRAWS]: false } });
      stage.pointer("pointermove", 345, 111);

      expect(position("a")?.x).toBe(295);

      stage.pointer("pointermove", 53, 111);

      expect(position("a")?.x).toBe(0);

      useSettingsStore.getState().setCanvas({ snapTargets: { [ESnapTarget.GUIDES]: false, [ESnapTarget.GRID]: true, [ESnapTarget.SCREEN]: false, [ESnapTarget.TEXTDRAWS]: false } });
      stage.pointer("pointermove", 53, 112);

      expect(position("a")?.x).toBe(3);

      stage.pointer("pointerup", 53, 112);
    });

    it("should catch on nothing while Control or Command is held, or while snapping is off", () => {
      stage.drag([150, 130], [345, 110], { ctrlKey: true });

      expect(position("a")?.x).toBe(295);

      useDocumentStore.getState().undo();
      useViewStore.getState().toggleOption(EViewOption.SNAPPING);
      stage.drag([150, 130], [345, 110]);

      expect(position("a")?.x).toBe(295);
    });

    it("should land on the grid while the grid shows", () => {
      useViewStore.getState().toggleOption(EViewOption.GRID);
      stage.drag([150, 150], [187, 163]);

      expect(position("a")).toEqual({ x: 140, y: 110 });
    });

    it("should land on the step positions are rounded to, or where the pointer is", () => {
      useSettingsStore.getState().setCanvas({ roundStep: 5 });
      stage.drag([150, 150], [173, 169], { ctrlKey: true });

      expect(position("a")).toEqual({ x: 125, y: 120 });

      useSettingsStore.getState().setCanvas({ round: false });
      useViewStore.setState({ camera: { x: 0, y: 0, zoom: 4 } });
      useDocumentStore.getState().select(["a"]);
      stage.drag([600, 600], [630, 600], { ctrlKey: true });

      expect(position("a")).toEqual({ x: 132.5, y: 120 });
    });
  });

  describe("a drag of a handle", () => {
    beforeEach(() => {
      useDocumentStore.getState().select(["a"]);
    });

    it("should resize the selected TextDraw as one step", () => {
      stage.drag([200, 200], [230, 180]);

      expect(textdraws()[0]).toMatchObject({ position: { x: 100, y: 100 }, textSize: { x: 130, y: 80 } });
      expect(steps()).toBe(4);
      expect(undoLabel(useDocumentStore.getState().history)).toBe("Resize");
    });

    it("should keep the shape with Shift and the middle with Alt", () => {
      stage.drag([200, 200], [230, 200], { shiftKey: true });

      expect(textdraws()[0]?.textSize).toEqual({ x: 130, y: 130 });

      useDocumentStore.getState().undo();
      stage.drag([200, 150], [230, 150], { altKey: true });

      expect(textdraws()[0]).toMatchObject({ position: { x: 70, y: 100 }, textSize: { x: 160, y: 100 } });
    });

    it("should have the dragged edge catch on what is near, and tell what it changes", () => {
      useViewStore.getState().toggleOption(EViewOption.SNAPPING);
      stage.pointer("pointerdown", 200, 150);
      stage.pointer("pointermove", 296, 150);

      expect(textdraws()[0]?.textSize.x).toBe(200);
      expect(useToolStore.getState().drag?.guides?.lines.map(line => line.position)).toEqual([300]);
      expect(useToolStore.getState().drag?.readout).toBe("200 × 100");

      stage.pointer("pointerup", 296, 150);
    });

    it.each(["_", "Hello"])("should have the edge of a box around \"%s\" catch by what is seen of it, the pixels the game adds included", (text) => {
      useDocumentStore.getState().change("Add TextDraw", document => addTextDraw(document, createTextDraw({ id: "box", name: "box", text, useBox: true, position: { x: 100, y: 330 }, letterSize: { x: 0.3, y: 5 }, textSize: { x: 200, y: 0 } })), null, ["box"]);
      useViewStore.getState().toggleOption(EViewOption.SNAPPING);
      stage.pointer("pointerdown", 203, 352);
      stage.pointer("pointermove", 298, 352);

      // The box ends 4 pixels after its limit, and the sprite starts at 300, which is where the guide is.
      expect(textdraws().at(-1)?.textSize.x).toBe(296);
      expect(useToolStore.getState().drag?.guides?.lines.map(line => line.position)).toEqual([300]);

      stage.pointer("pointerup", 298, 352);
    });

    it("should be given up on Escape", () => {
      const { history } = useDocumentStore.getState();

      stage.pointer("pointerdown", 200, 200);
      stage.pointer("pointermove", 260, 260);
      key("keydown", "Escape");

      expect(useDocumentStore.getState().history).toBe(history);
      expect(selected()).toEqual(["a"]);
    });

    it("should scale several together by the frame around them all, as one step", () => {
      const { past } = useDocumentStore.getState().history;

      // The two are 300 by 210 together, from (100, 100) to (400, 310).
      useDocumentStore.getState().select(["a", "b"]);
      stage.drag([400, 310], [550, 415], { ctrlKey: true });

      expect(textdraws().slice(0, 2)).toMatchObject([
        { position: { x: 100, y: 100 }, textSize: { x: 150, y: 150 } },
        { position: { x: 400, y: 265 }, textSize: { x: 150, y: 150 } },
      ]);
      expect(useDocumentStore.getState().history.past).toHaveLength(past.length + 1);
      expect(selected()).toEqual(["a", "b"]);
    });

    it("should not be there for a locked TextDraw, nor on one of several, whose corner is a TextDraw like any other", () => {
      useDocumentStore.getState().select(["a", "b"]);
      stage.drag([198, 198], [208, 198]);

      expect(textdraws().slice(0, 2)).toMatchObject([{ position: { x: 110, y: 100 }, textSize: { x: 100, y: 100 } }, { position: { x: 310, y: 210 } }]);

      useDocumentStore.getState().undo();
      useDocumentStore.getState().select(["a"]);
      useDocumentStore.getState().setLocked(["a"], true);
      stage.drag([198, 198], [208, 198]);

      expect(textdraws()[0]?.textSize).toEqual({ x: 100, y: 100 });
    });
  });

  describe("a drag on nothing", () => {
    it("should select what its rectangle touches once it ends, and frame it meanwhile", () => {
      stage.pointer("pointerdown", 50, 50);
      stage.pointer("pointermove", 310, 220);

      expect(selected()).toEqual([]);
      expect(useToolStore.getState().drag).toMatchObject({ marquee: { rect: { x: 50, y: 50, width: 260, height: 170 }, ids: ["a", "b"] }, readout: "2 touched" });

      stage.pointer("pointerup", 310, 220);

      expect(selected()).toEqual(["a", "b"]);
      expect(steps()).toBe(3);
    });

    it("should select only what it encloses with Alt held", () => {
      stage.drag([50, 50], [310, 220], { altKey: true });

      expect(selected()).toEqual(["a"]);
    });

    it("should add to what was selected with Shift, Control or Command held", () => {
      useDocumentStore.getState().select(["over"]);
      stage.drag([50, 50], [210, 210], { shiftKey: true });

      expect(selected()).toEqual(["over", "a"]);
    });

    it("should leave out what is hidden or locked", () => {
      useDocumentStore.getState().setHidden(["a"], true);
      useDocumentStore.getState().setLocked(["over"], true);
      stage.drag([50, 50], [600, 440]);

      expect(selected()).toEqual(["b"]);
    });

    it("should bring back what was selected on Escape", () => {
      useDocumentStore.getState().select(["over"]);
      stage.pointer("pointerdown", 50, 50);

      expect(selected()).toEqual([]);

      stage.pointer("pointermove", 210, 210);
      key("keydown", "Escape");

      expect(selected()).toEqual(["over"]);
    });
  });

  describe("the cursor", () => {
    it("should say what a press would do: move, resize one way or another, or nothing much", () => {
      const read = (x: number, y: number): string => {
        stage.pointer("pointermove", x, y);

        return stage.container.style.cursor;
      };

      expect(read(150, 150)).toBe("move");
      expect(read(600, 50)).toBe("");

      useDocumentStore.getState().select(["a"]);

      expect([read(100, 100), read(150, 100), read(200, 100), read(200, 150)]).toEqual(["nwse-resize", "ns-resize", "nesw-resize", "ew-resize"]);
      expect(read(150, 150)).toBe("move");
    });

    it("should say that a drag would leave a copy while Alt is held", () => {
      stage.pointer("pointermove", 150, 150);
      key("keydown", "Alt");

      expect(stage.container.style.cursor).toBe("copy");

      key("keyup", "Alt");

      expect(stage.container.style.cursor).toBe("move");
    });

    it("should stay what the drag does wherever the pointer goes", () => {
      useDocumentStore.getState().select(["a"]);
      stage.pointer("pointerdown", 200, 200);
      stage.pointer("pointermove", 700, 500);

      expect(stage.container.style.cursor).toBe("nwse-resize");

      stage.pointer("pointerup", 700, 500);
      stage.pointer("pointermove", 720, 20);

      expect(stage.container.style.cursor).toBe("");
    });

    it("should be the hand while the hand is what a press would use", () => {
      stage.pointer("pointermove", 150, 150);
      useViewStore.getState().toggleHand();

      expect(stage.container.style.cursor).toBe("grab");

      useViewStore.getState().toggleHand();

      expect(stage.container.style.cursor).toBe("move");
    });

    it("should be the usual one once the pointer has left the stage", () => {
      stage.pointer("pointermove", 150, 150);
      useCursorStore.getState().move(null);

      expect(stage.container.style.cursor).toBe("");
    });
  });

  describe("a tool that draws", () => {
    it("should draw over whatever is there, as one step, and be put down with that", () => {
      useToolStore.getState().take(ETextDrawKind.BOX);
      stage.drag([120, 120], [220, 170]);

      expect(textdraws()).toHaveLength(4);
      expect(getTextDrawKind(textdraws().at(-1)!)).toBe(ETextDrawKind.BOX);
      expect(position("a")).toEqual({ x: 100, y: 100 });
      expect(selected()).toEqual([textdraws().at(-1)?.id]);
      expect(steps()).toBe(4);
      expect(useToolStore.getState()).toMatchObject({ tool: null, drag: null, held: null });
      // The next drag moves and selects again.
      stage.drag([600, 50], [610, 60]);

      expect(selected()).toEqual([]);
    });

    it("should put one of the usual size where it is clicked", () => {
      useToolStore.getState().take(ETextDrawKind.SPRITE);
      stage.click(150, 150);

      expect(textdraws().at(-1)).toMatchObject({ position: { x: 150, y: 150 }, textSize: { x: 64, y: 64 } });
      expect(selected()).toEqual([textdraws().at(-1)?.id]);
      expect(useToolStore.getState().tool).toBeNull();
    });

    it("should put it right on what is near, and where the pointer is with Control held, also on a handle of what is selected", () => {
      useViewStore.getState().toggleOption(EViewOption.SNAPPING);
      useDocumentStore.getState().select(["a"]);

      for (const [init, place] of [[{}, 200], [{ ctrlKey: true }, 203]] as const) {
        useToolStore.getState().take(ETextDrawKind.SPRITE);
        stage.click(203, 203, init);

        expect(textdraws().at(-1)?.position).toEqual({ x: place, y: place });

        useDocumentStore.getState().undo();
      }

      expect(textdraws()).toHaveLength(3);
      expect(selected()).toEqual(["a"]);
    });

    it("should have what is typed next go into a text, and into nothing else", async () => {
      await TYPING_PART.load();
      beCanvas();
      useToolStore.getState().take(ETextDrawKind.SPRITE);
      stage.drag([20, 20], [60, 60]);

      expect(usePropertiesStore.getState().asked).toBeNull();

      useToolStore.getState().take(ETextDrawKind.TEXT);
      stage.drag([20, 300], [220, 340]);

      expect(typedOn()).toBe(selected()[0]);

      useToolStore.getState().take(ETextDrawKind.TEXT);
      stage.click(20, 400);

      expect(typedOn()).toBe(selected()[0]);
    });

    it("should be given up on Escape, with what was selected still so, and stay taken up", () => {
      useDocumentStore.getState().select(["a"]);
      useToolStore.getState().take(ETextDrawKind.BOX);
      stage.pointer("pointerdown", 20, 20);

      expect(selected()).toEqual(["a"]);

      stage.pointer("pointermove", 80, 80);

      expect(textdraws()).toHaveLength(4);

      key("keydown", "Escape");
      stage.pointer("pointerup", 80, 80);

      expect(textdraws()).toHaveLength(3);
      expect(selected()).toEqual(["a"]);
      expect(steps()).toBe(3);
      expect(useToolStore.getState().tool).toBe(ETextDrawKind.BOX);
    });

    it("should take no handle, and say so with the cursor wherever the pointer is", () => {
      useDocumentStore.getState().select(["a"]);
      useToolStore.getState().take(ETextDrawKind.BOX);

      for (const [x, y] of [[200, 200], [150, 150], [600, 50]] as const) {
        stage.pointer("pointermove", x, y);

        expect(stage.container.style.cursor).toBe("crosshair");
      }

      stage.drag([200, 200], [260, 260]);

      expect(textdraws().find(textdraw => textdraw.id === "a")?.textSize).toEqual({ x: 100, y: 100 });
      expect(textdraws()).toHaveLength(4);
    });

    it("should give way to a press that pans", () => {
      useToolStore.getState().take(ETextDrawKind.BOX);
      stage.drag([20, 20], [60, 60], { button: 1 });

      expect(textdraws()).toHaveLength(3);
      expect(useToolStore.getState().tool).toBe(ETextDrawKind.BOX);
    });
  });

  describe("alt held with something selected", () => {
    const measured = (): unknown => useToolStore.getState().distances?.to ?? null;
    const b = { x: 300, y: 210, width: 100, height: 100 };

    beforeEach(() => {
      useDocumentStore.getState().select(["a"]);
    });

    it("should measure to what the pointer is over, whether the key or the pointer comes first, until the key is let go of", () => {
      stage.pointer("pointermove", 320, 230);
      expect(measured()).toBeNull();

      key("keydown", "Alt");
      expect(measured()).toEqual(b);
      expect(stage.container.style.cursor).toBe("copy");

      key("keyup", "Alt");
      expect(measured()).toBeNull();

      stage.pointer("pointermove", 600, 50);
      stage.pointer("pointermove", 320, 230, { altKey: true });
      expect(measured()).toEqual(b);
    });

    it("should go by the key itself where the browser says of it what held before, as Firefox does on Linux", () => {
      stage.pointer("pointermove", 320, 230);
      key("keydown", "Alt", { altKey: false });
      expect(measured()).toEqual(b);

      // Whatever else is pressed meanwhile is told with it.
      key("keydown", "Shift", { altKey: true, shiftKey: false });
      expect(measured()).toEqual(b);

      key("keyup", "Alt", { altKey: true });
      expect(measured()).toBeNull();
      expect(stage.container.style.cursor).toBe("move");

      // Alt that goes down after Shift is called Meta there.
      key("keydown", "Meta", { code: "AltLeft", altKey: true, metaKey: false, shiftKey: true });
      expect(measured()).toEqual(b);
      expect(useToolStore.getState().isDeep).toBe(false);
      key("keyup", "Meta", { code: "AltLeft", shiftKey: true });
      expect(measured()).toBeNull();
    });

    it("should measure nothing from the press on, have a drag make its copy, and measure again once it is let go of", () => {
      stage.pointer("pointermove", 150, 150, { altKey: true });
      expect(measured()).toEqual({ x: 0, y: 0, width: 640, height: 448 });

      stage.pointer("pointerdown", 150, 150, { altKey: true });
      expect(measured()).toBeNull();

      stage.pointer("pointermove", 150, 300, { altKey: true, buttons: 1 });
      expect(measured()).toBeNull();

      stage.pointer("pointerup", 150, 300, { altKey: true });
      expect(textdraws()).toHaveLength(4);
      expect(measured()).toEqual({ x: 0, y: 0, width: 640, height: 448 });
    });

    it("should measure nothing where a key is typed in a field, until the pointer moves over the canvas with it", () => {
      const field = document.body.appendChild(document.createElement("input"));

      stage.pointer("pointermove", 320, 230);
      field.focus();
      key("keydown", "Alt");
      expect(measured()).toBeNull();

      stage.pointer("pointermove", 321, 230, { altKey: true });
      expect(measured()).toEqual(b);
      field.remove();
    });

    it("should measure nothing once another window has the keyboard, nor for a finger", () => {
      stage.pointer("pointermove", 320, 230, { altKey: true });
      window.dispatchEvent(new Event("blur"));
      expect(measured()).toBeNull();

      stage.pointer("pointermove", 321, 230, { altKey: true, pointerType: "touch" });
      expect(measured()).toBeNull();
    });
  });

  describe("the tool that zooms", () => {
    beforeEach(() => {
      layGuides([EAxis.X, 320]);
      useDocumentStore.getState().select(["a"]);
      useToolStore.getState().take(EStageTool.ZOOM);
    });

    it("should leave everything as it is where it is pressed and dragged: a TextDraw, a handle, a guide", () => {
      const { history } = useDocumentStore.getState();

      stage.click(320, 230);
      stage.drag([150, 150], [400, 300]);
      stage.drag([200, 200], [260, 260]);
      stage.drag([320, 50], [400, 50]);
      stage.pointer("pointermove", 150, 150);

      expect(useDocumentStore.getState().history).toBe(history);
      expect(selected()).toEqual(["a"]);
      expect(useToolStore.getState()).toMatchObject({ tool: EStageTool.ZOOM, handle: null, held: null, drag: null });
      expect(useHoverStore.getState().id).toBeNull();
    });

    it("should zoom in a step where it is clicked, and out with Alt held, with what is under the pointer staying under it", () => {
      const zooms = [{}, { detail: 2 }, { altKey: true }].map((init) => {
        stage.click(150, 150, init);

        const { camera } = useViewStore.getState();

        expect(screenToWorld(camera, { x: 150, y: 150 }).x).toBeCloseTo(150, 6);
        expect(screenToWorld(camera, { x: 150, y: 150 }).y).toBeCloseTo(150, 6);

        return camera.zoom;
      });

      expect(zooms).toEqual([1.5, 2, 1.5]);
      expect(useToolStore.getState().tool).toBe(EStageTool.ZOOM);
    });

    it("should fill the view with the frame it draws, whichever way that is drawn, and with Alt all the same", () => {
      for (const init of [{}, { altKey: true }]) {
        useViewStore.setState({ camera: { x: 0, y: 0, zoom: 1 } });
        stage.drag([400, 300], [200, 140], init);

        // As wide as the stage, and in the middle of its height.
        expect(useViewStore.getState().camera).toEqual({ x: 200, y: 140, zoom: 5 });
      }
    });

    it("should say the zoom the frame comes to while it is drawn, and be given up on Escape and stay taken up", () => {
      stage.pointer("pointerdown", 200, 140);
      stage.pointer("pointermove", 400, 300);
      expect(useToolStore.getState().drag).toMatchObject({ kind: "zoom", readout: "500%", marquee: { rect: { x: 200, y: 140, width: 200, height: 160 }, ids: ["a"] } });

      key("keydown", "Escape");
      stage.pointer("pointerup", 400, 300);
      stage.pointer("click", 400, 300);

      expect(useViewStore.getState().camera).toEqual({ x: 0, y: 0, zoom: 1 });
      expect(useToolStore.getState()).toMatchObject({ tool: EStageTool.ZOOM, drag: null });
      expect(selected()).toEqual(["a"]);
    });

    it("should take a frame that ends where it began for a click", () => {
      stage.pointer("pointerdown", 150, 150);
      stage.pointer("pointermove", 200, 200);
      stage.pointer("pointermove", 151, 150);
      stage.pointer("pointerup", 151, 150);
      stage.pointer("click", 151, 150);

      expect(useViewStore.getState().camera.zoom).toBe(1.5);
    });

    it("should say with the cursor which way a click zooms, over anything, and that a guide comes out of a ruler", () => {
      stage.pointer("pointermove", 200, 200);
      expect(stage.container.style.cursor).toBe("zoom-in");

      key("keydown", "Alt");
      expect(stage.container.style.cursor).toBe("zoom-out");

      key("keyup", "Alt");
      expect(stage.container.style.cursor).toBe("zoom-in");

      useViewStore.getState().toggleOption(EViewOption.RULERS);
      stage.pointer("pointermove", 200, 5);
      expect(stage.container.style.cursor).toBe("ns-resize");
      stage.drag([200, 5], [200, 300]);

      expect(readGuideList()).toHaveLength(2);
      expect(useViewStore.getState().camera.zoom).toBe(1);
    });

    it("should keep the menus of the browser shut as Alt is let go of over the canvas, where the cursor turned with it", () => {
      const unwatch = watchAltKey();

      key("keydown", "Alt");
      expect(key("keyup", "Alt").defaultPrevented).toBe(false);

      stage.pointer("pointermove", 200, 200);
      key("keydown", "Alt");
      expect(key("keyup", "Alt").defaultPrevented).toBe(true);
      unwatch();
    });

    it("should give way to a press that pans, and go on after it", () => {
      key("keydown", " ", { code: "Space" });
      stage.drag([150, 150], [160, 160]);
      key("keyup", " ", { code: "Space" });

      expect(useViewStore.getState().camera).toEqual({ x: -10, y: -10, zoom: 1 });
      expect(useToolStore.getState().tool).toBe(EStageTool.ZOOM);
    });

    it("should zoom in under a finger, and draw a frame with one that slides", () => {
      stage.click(150, 150, { pointerType: "touch" });
      expect(useViewStore.getState().camera.zoom).toBe(1.5);

      useViewStore.setState({ camera: { x: 0, y: 0, zoom: 1 } });
      stage.drag([200, 140], [400, 300], { pointerType: "touch" });
      expect(useViewStore.getState().camera.zoom).toBe(5);
    });

    it("should leave the guide selected that is", () => {
      useGuideStore.getState().select("x320");
      stage.click(150, 150);

      expect(useGuideStore.getState().selected).toBe("x320");
    });
  });

  describe("beside the navigation", () => {
    it("should neither select nor move with a press that pans", () => {
      useViewStore.getState().toggleHand();
      stage.drag([150, 150], [190, 150]);

      expect(position("a")).toEqual({ x: 100, y: 100 });
      expect(selected()).toEqual([]);
      expect(useViewStore.getState().camera.x).toBe(-40);

      useViewStore.getState().toggleHand();
      stage.drag([190, 150], [170, 150], { button: 1 });

      expect(selected()).toEqual([]);
    });

    it("should work with one finger, and give up what it began when a second one goes down to move the canvas", () => {
      stage.pointer("pointerdown", 150, 150, { pointerType: "touch", pointerId: 7 });
      stage.pointer("pointermove", 180, 150, { pointerType: "touch", pointerId: 7 });

      expect(position("a")?.x).toBe(130);

      stage.pointer("pointerdown", 400, 400, { pointerType: "touch", pointerId: 8 });

      expect(position("a")?.x).toBe(100);

      stage.pointer("pointermove", 200, 150, { pointerType: "touch", pointerId: 7 });

      expect(position("a")?.x).toBe(100);

      stage.pointer("pointerup", 200, 150, { pointerType: "touch", pointerId: 7 });
      stage.pointer("pointerup", 400, 400, { pointerType: "touch", pointerId: 8 });
      stage.drag([150, 150], [160, 150], { pointerType: "touch", pointerId: 9 });
    });
  });

  it("should leave the press of a finger that is held in one place to the menu it asks for", () => {
    const heard = vi.fn();

    window.addEventListener("contextmenu", heard);
    stage.pointer("pointerdown", 150, 150, { pointerType: "touch", pointerId: 7 });
    stage.pointer("contextmenu", 150, 150, { pointerType: "touch", pointerId: 7 });
    window.removeEventListener("contextmenu", heard);
    stage.pointer("pointermove", 190, 150, { pointerType: "touch", pointerId: 7 });

    expect(heard).toHaveBeenCalledOnce();
    expect(selected()).toEqual(["a"]);
    expect(position("a")).toEqual({ x: 100, y: 100 });
    expect(useDocumentStore.getState().history.gesture).toBeNull();
  });

  it("should stop listening once it is stopped", () => {
    stage.dispose();
    stage.click(150, 150);

    expect(selected()).toEqual([]);
  });
});
