import type { IDocument, TPieceKind, TPieceValues } from "@satd/model";
import type { JSX } from "react";

import type { IDraw } from "../../test/sheet.ts";
import type { ITypingAim } from "../types/typing.type.ts";

import { invariant } from "@eoussama/core";
import { createTextDraw, EPieceKind, isTextFont, listGroupTextDraws } from "@satd/model";
import { addSetting, isPiece, settleSettings, takeSetting } from "@satd/prefab";
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import PrefabSettings from "../../components/prefabs/prefab-settings/PrefabSettings.tsx";
import SelectionProperties from "../../components/properties/selection-properties/SelectionProperties.tsx";
import { TooltipProvider } from "../../components/ui/tooltip.tsx";
import { useSelectedTextDraws } from "../../hooks/selected-textdraws.hook.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { nest } from "../../test/groups.ts";
import { putPiece } from "../../test/pieces.ts";
import { editCopies, knowPrefabs } from "../../test/prefabs.ts";
import { editPrefabAlone, giveCopy, makeCard, onPiece, onTextDraw } from "../../test/settings.ts";
import { createDraw } from "../../test/sheet.ts";
import { addTextDraw } from "../document/document.helper.ts";
import { findCopyTextAt } from "../prefab/text.helper.ts";
import { toCopyAim, toPieceAim, toTextAim } from "./aim.helper.ts";
import { toFieldText } from "./break.helper.ts";
import { beginTyping } from "./session.helper.ts";



/*
 * What is typed on the canvas against the same typed in the field of it in the properties: the document is the same after either, and so is what one undo takes back.
 * It is held to that by chance, in documents with texts, with what is ready-made, with copies of a prefab that were given something and were not, and with locks,
 * and on the tab of a prefab.
 */

/**
 * @description
 * What a text is typed in letter by letter, each with what it says by then
 */
type TStates = ReadonlyArray<string>;

/**
 * @description
 * What can be typed
 */
const PIECES_OF_TEXT: ReadonlyArray<string> = ["a", "W", " ", "~n~", "~r~", "~", "60%", "é", "*", "\"", "$1,200"];

/**
 * @description
 * How many documents are made up for each of the tests
 */
const SEEDS = 25;

let canvas: HTMLElement;
let stays = 0;

/**
 * @description
 * Read the document
 *
 * @returns The document
 */
function read(): IDocument {
  return useDocumentStore.getState().history.present.state;
}

/**
 * @description
 * The properties of what is selected, or those of the settings of the prefab that is on
 *
 * @returns The rendered properties
 */
function Properties(): JSX.Element {
  const textdraws = useSelectedTextDraws();

  return <TooltipProvider>{textdraws.length === 0 ? <PrefabSettings /> : <SelectionProperties textdraws={textdraws} />}</TooltipProvider>;
}

/**
 * @description
 * Make up what somebody types: what the text says after each letter that comes in or goes, the last of which is not what it said before
 *
 * @param draw - Where the numbers come from
 * @param text - What it says
 * @returns What it says after each of them
 */
function drawStates(draw: IDraw, text: string): TStates {
  const states: Array<string> = [];
  let now = text;

  for (let count = draw.below(6) + 1; count > 0 || now === text; count--) {
    const [start, length] = [draw.below(now.length + 1), draw.pick([0, 0, 1, now.length])];

    now = now.slice(0, start) + (length > 0 && draw.below(2) === 0 ? "" : draw.pick(PIECES_OF_TEXT)) + now.slice(start + length);
    states.push(now);
  }

  return states;
}

/**
 * @description
 * Type on the canvas, and leave
 *
 * @param aim - The text
 * @param states - What it says after each letter
 */
function typeOnCanvas(aim: ITypingAim, states: TStates): void {
  const field = canvas.appendChild(document.createElement("textarea"));

  act(() => {
    field.value = toFieldText(aim.textdraw.text);
    field.focus();
    field.select();
    beginTyping(aim, field, `canvas-${++stays}`);

    for (const state of states) {
      field.value = toFieldText(state);
      field.setSelectionRange(field.value.length, field.value.length);
      field.dispatchEvent(new InputEvent("input", { inputType: "insertText", bubbles: true }));
    }

    field.blur();
  });
}

/**
 * @description
 * Type in a field of the properties, and leave
 *
 * @param name - What the field is called
 * @param states - What it holds after each letter
 */
function typeInField(name: string, states: TStates): void {
  render(<Properties />);
  fireEvent.focus(screen.getByRole("textbox", { name }));

  for (const state of states) {
    fireEvent.change(screen.getByRole("textbox", { name }), { target: { value: state } });
  }

  fireEvent.blur(screen.getByRole("textbox", { name }));
  cleanup();
}

/**
 * @description
 * Type the same on the canvas and in a field, each from where the document stands now, and hold what comes of the one to what comes of the other
 *
 * @param aim - The text on the canvas
 * @param draw - Where the numbers come from
 * @param name - What the field is called
 * @param select - Selects what the field is of, where that is not what is selected
 */
function compare(aim: ITypingAim, draw: IDraw, name: string, select: () => void = () => {}): void {
  const before = useDocumentStore.getState();
  const states = drawStates(draw, aim.textdraw.text);

  typeOnCanvas(aim, states);

  const typed = read();

  expect(typed.textdraws.find(({ id }) => id === aim.textdraw.id)?.text).toBe(states.at(-1));
  expect(useDocumentStore.getState().history.past).toHaveLength(before.history.past.length + 1);
  useDocumentStore.getState().undo();
  expect(read()).toBe(before.history.present.state);

  useDocumentStore.setState(before);
  select();
  typeInField(name, states);

  expect(JSON.stringify(typed)).toBe(JSON.stringify(read()));
  useDocumentStore.setState(before);
}

/**
 * @description
 * Lay out a project with a text, what is ready-made and two copies of a card, one of which was given something, and lock some of it
 *
 * @param draw - Where the numbers come from
 */
function layProject(draw: IDraw): void {
  const kinds: ReadonlyArray<readonly [TPieceKind, TPieceValues]> = [
    [EPieceKind.BUTTON, { text: draw.pick(["Button", "", "~g~Buy~n~it"]) }],
    [EPieceKind.WINDOW, {}],
    [EPieceKind.RADIAL, { "text-kind": draw.pick(["percent", "own"]), "text": "HP", "full": draw.below(101), "dots": 8 }],
  ];
  const bare = addTextDraw({ ...read(), textdraws: [], groups: [] }, createTextDraw({ id: "free", name: "free", text: "Free", position: { x: 20, y: 20 } }));
  const made = kinds.reduce((next, [kind, values], index) => putPiece(next, kind, values, { x: 40 + index * 150, y: 300 }), bare);

  knowPrefabs(makeCard());
  editCopies(made, makeCard(), 0, 120);
  giveCopy(draw.pick(["card", "card_2"]), "name", "Rifle");

  const { setLocked } = useDocumentStore.getState();

  setLocked(read().textdraws.filter(({ part }) => part !== undefined && draw.below(6) === 0).map(({ id }) => id), true);
}

describe("a text that is typed on the canvas, against one that is typed in the properties", () => {
  beforeEach(() => {
    canvas = document.body.appendChild(document.createElement("main"));
    canvas.dataset.slot = "canvas";
    canvas.tabIndex = 0;
  });

  afterEach(() => {
    canvas.remove();
  });

  it("should be the same for every text by itself, in a copy and in what is ready-made as well", () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const draw = createDraw(seed);

      layProject(draw);

      const textdraw = draw.pick(read().textdraws.filter(({ font }) => isTextFont(font)));

      useDocumentStore.getState().select([textdraw.id]);
      compare(toTextAim(textdraw), draw, "Text");
    }
  });

  it("should be the same for the words of what is ready-made, with all of it selected as one", () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const draw = createDraw(seed);

      layProject(draw);

      const { locked } = useDocumentStore.getState();
      const aims = read().groups.filter(isPiece).flatMap((group) => {
        const aim = toPieceAim(read(), group, locked);

        // A ring that says how full it is has no field for what it says.
        return aim === null || group.piece.values["text-kind"] === "percent" ? [] : [[group, aim] as const];
      });

      if (aims.length > 0) {
        const [group, aim] = draw.pick(aims);

        useDocumentStore.getState().select([], [group.id]);
        compare(aim, draw, group.piece.kind === EPieceKind.WINDOW ? "Title" : group.piece.kind === EPieceKind.RADIAL ? "Own text" : "Text");
      }
    }
  });

  it("should be what a copy of a prefab is given, where the text takes a setting of that", () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const draw = createDraw(seed);

      layProject(draw);
      useDocumentStore.getState().setLocked([...useDocumentStore.getState().locked], false);

      const copy = draw.pick(read().groups.filter(group => group.copy !== undefined)).id;
      const [part, name] = draw.pick([["title", "Name"], ["price", "Price"]] as const);
      const textdraw = read().textdraws.find(other => other.group === copy && other.part === part);

      invariant(textdraw, `There is no ${part}`);
      useDocumentStore.getState().select([textdraw.id]);
      compare(toTextAim(textdraw), draw, name, () => useDocumentStore.getState().select([], [copy]));
    }
  });

  it("should be what a copy is given with all of it selected as one, where several texts take the setting and where what is ready-made in it does", () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const draw = createDraw(seed);
      const card = makeCard();
      const [labeled] = addSetting(card.document, [onPiece("button", "text")], "Label");
      // The price is the same text as the name.
      const shared = { ...card, document: settleSettings(labeled, takeSetting(labeled, [onTextDraw("price", "text")], "name")) };

      knowPrefabs(shared);
      editCopies(nest(), shared, 0, 120);

      const { groups, textdraws } = read();
      const copy = draw.pick(groups.filter(group => group.copy !== undefined)).id;

      if (draw.below(2) === 0) {
        giveCopy(copy, draw.pick(["name", "label"]), "Rifle");
      }

      const [part, name] = draw.pick([["title", "Name"], ["price", "Name"], ["button_label", "Label"]] as const);
      const inside = new Set(listGroupTextDraws({ groups, textdraws }, [copy]));
      const label = textdraws.find(({ id, part: other }) => other === part && inside.has(id));

      useDocumentStore.getState().select([], [copy]);

      const text = findCopyTextAt([label?.id ?? ""]);
      const aim = text === null ? null : toCopyAim(read(), text, new Set());

      invariant(aim, `There is no ${part}`);
      compare(aim, draw, name);
    }
  });

  it("should be the setting itself on the tab of the prefab, for what is ready-made in it as well", () => {
    for (let seed = 1; seed <= SEEDS; seed++) {
      const draw = createDraw(seed);

      const card = makeCard();
      const [labeled] = addSetting(card.document, [onPiece("button", "text")], "Label");

      // The words of the button are one as well, and the price is the same text as the name.
      editPrefabAlone({ ...card, document: settleSettings(labeled, takeSetting(labeled, [onTextDraw("price", "text")], "name")) });

      const button = read().groups.filter(isPiece).find(({ id }) => id === "button");
      const textdraw = draw.pick(read().textdraws.filter(({ settings }) => settings?.text === "name"));
      const aim = draw.below(2) === 0 || button === undefined ? null : toPieceAim(read(), button, new Set());

      // On the canvas that is selected which is typed in, and on the tab of the prefab nothing is.
      useDocumentStore.getState().select(aim === null ? [textdraw.id] : [], aim === null ? [] : ["button"]);
      compare(aim ?? toTextAim(textdraw), draw, aim === null ? "Name" : "Label", () => useDocumentStore.getState().select([]));
    }
  });
});
