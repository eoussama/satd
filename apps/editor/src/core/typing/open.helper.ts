import type { ITextDraw } from "@satd/model";

import type { ITypingAim } from "../types/typing.type.ts";

import { t } from "@satd/language";
import { ELayoutKind } from "@satd/layout";
import { isTextFont, toChannels } from "@satd/model";
import { useDocumentStore } from "../../state/document.state.ts";
import { usePropertiesStore } from "../../state/properties.state.ts";
import { askForPart } from "../app/ask.helper.ts";
import { TYPING_PART } from "../consts/part.const.ts";
import { TYPING_HELP_ID } from "../consts/typing.const.ts";
import { EAsk } from "../enums/ask.enum.ts";
import { EHalf } from "../enums/half.enum.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { showHalf } from "../panel/half.helper.ts";
import { hasOwnText } from "../piece/label.helper.ts";
import { readPieces } from "../piece/read.helper.ts";
import { getTextExtent } from "../textdraw/extent.helper.ts";
import { isBlankText } from "../textdraw/kind.helper.ts";
import { findCanvas } from "../utils/focus.ts";
import { toDocumentText, toFieldText } from "./break.helper.ts";



/*
 * How a text is gone into to type right on the canvas. What goes on from there is a part of its own, and comes as it is needed (session.helper.ts).
 * The field is made here, and has the keys from the very press that asks for it: no key is lost until the rest is there, and a tablet shows its keyboard
 * for no focus that comes later.
 */

/**
 * @description
 * How many stays in a text there were. Each is told apart from every other, so that what is typed in one is one step, and never part of an earlier one.
 */
let stays = 0;

/**
 * @description
 * How the field is styled: there, with the focus, and seen by nobody. What is typed in it is drawn in the letters of the game.
 */
const FIELD_CLASS = "pointer-events-none absolute top-0 left-0 m-0 h-4 w-px resize-none overflow-hidden border-0 p-0 text-base/4 opacity-0 outline-none";

/**
 * @description
 * Check if a text has the end of a line of a script in it, which is no new line of the game's. A field has no other way to show one,
 * so the first letter that is typed would change it.
 *
 * @param text - The text
 * @returns True if it has one, false otherwise
 */
export function holdsLineEnd(text: string): boolean {
  return /[\n\r]/.test(text);
}

/**
 * @description
 * Check if there is anything of a TextDraw on the canvas to type into: a text that is shown, whose letters can be seen, with some of them on the screen
 * or with none in it at all. Any other is changed in the properties.
 *
 * @param textdraw - The TextDraw
 * @returns True if it is typed on the canvas, false otherwise
 */
export function canTypeOn(textdraw: ITextDraw): boolean {
  const { backgroundColor, color, font, id, letterSize, outline, shadow, text } = textdraw;
  const layout = readScreenLayout().layouts.get(id) ?? null;
  const hasEdge = (outline !== 0 || shadow !== 0) && toChannels(backgroundColor).alpha > 0;

  if (!isTextFont(font) || layout?.kind !== ELayoutKind.TEXT || useDocumentStore.getState().hidden.has(id) || holdsLineEnd(text)) {
    return false;
  }

  const isSeen = letterSize.x !== 0 && letterSize.y !== 0 && (toChannels(color).alpha > 0 || hasEdge);

  return isSeen && (isBlankText(text.replaceAll(/~[^~]*~/g, "")) || getTextExtent(layout).lines.some(line => line !== null));
}

/**
 * @description
 * Take the field of a text away once the focus has gone on from it. Taken away in the middle of that, the browser would start over from the top of the page,
 * and the Tab key would go nowhere.
 *
 * @param field - The field
 */
export function removeField(field: HTMLTextAreaElement): void {
  setTimeout(() => field.remove());
}

/**
 * @description
 * Keep the key that asked for a field from typing in it for as long as it is still down: what it repeats would take the place of all that is selected
 *
 * @param field - The field
 */
function passHeldKey(field: HTMLTextAreaElement): void {
  const passing = new AbortController();

  field.addEventListener("keydown", (event) => {
    if (event.repeat) {
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    else {
      passing.abort();
    }
  }, { signal: passing.signal });
  field.addEventListener("keyup", () => passing.abort(), { signal: passing.signal });
}

/**
 * @description
 * Make the field of a text on the canvas, which has the focus and all of the text selected, as the area in the properties has it:
 * most texts are a copy of another that is to say something else
 *
 * @param aim - The text
 * @returns The field
 */
function openField(aim: ITypingAim): HTMLTextAreaElement {
  const { name: called, textdraw } = aim;
  const field = document.createElement("textarea");

  field.value = toFieldText(textdraw.text);
  field.className = FIELD_CLASS;
  field.dataset.slot = "canvas-text";
  // Until something is typed in it, an undo is that of the document.
  field.dataset.settled = "";
  field.spellcheck = false;
  field.wrap = "off";
  field.dir = "ltr";

  for (const [name, value] of Object.entries({ "aria-label": t("typing.open.textOfCalled", { called }), "aria-describedby": TYPING_HELP_ID, "autocomplete": "off", "autocorrect": "off", "autocapitalize": "off" })) {
    field.setAttribute(name, value);
  }

  passHeldKey(field);
  findCanvas()?.append(field);
  field.focus({ preventScroll: true });
  field.select();

  return field;
}

/**
 * @description
 * Have the text say what is typed in its field until what shows it has arrived, and hand the field over to that.
 * Where it cannot be loaded, which is said, the text is typed in the properties.
 *
 * @param aim - The text
 * @param field - Its field
 * @param stay - What tells the changes of this stay in it from all others, for them to be one step
 * @returns A promise that settles once the field is handed over or gone
 */
async function waitForPart(aim: ITypingAim, field: HTMLTextAreaElement, stay: string): Promise<void> {
  const waiting = new AbortController();

  const end = (): void => {
    waiting.abort();
    removeField(field);
  };

  field.addEventListener("keydown", (event) => {
    if (!event.isComposing && (event.key === "Escape" || (event.key === "Enter" && (event.ctrlKey || event.metaKey)))) {
      event.preventDefault();
      event.stopPropagation();
      findCanvas()?.focus({ preventScroll: true });
    }
  }, { signal: waiting.signal });

  field.addEventListener("input", () => {
    field.toggleAttribute("data-settled", false);
    useDocumentStore.getState().change(aim.action, document => aim.write(document, toDocumentText(field.value)), stay);
  }, { signal: waiting.signal });
  field.addEventListener("blur", () => document.activeElement !== field && end(), { signal: waiting.signal });

  const part = await askForPart(TYPING_PART, t("typing.typingOnTheCanvas"));

  if (waiting.signal.aborted) {
    return;
  }

  if (part !== null) {
    waiting.abort();
    part.beginTyping(aim, field, stay);

    return;
  }

  end();
  showHalf(EHalf.PROPERTIES);

  // A ring that still says how full it is has no field for what it says.
  if (readPieces().every(hasOwnText)) {
    usePropertiesStore.getState().ask(EAsk.TEXT);
  }
}

/**
 * @description
 * Go into a text to type right on the canvas, with all of it selected
 *
 * @param aim - The text, of whose TextDraw canTypeOn says yes
 */
export function typeOn(aim: ITypingAim): void {
  const field = openField(aim);
  const stay = `canvas-text-${++stays}`;
  const part = TYPING_PART.get();

  if (part === null) {
    void waitForPart(aim, field, stay);
  }
  else {
    part.beginTyping(aim, field, stay);
  }
}
