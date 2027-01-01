import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { ICamera, IRect } from "@satd/viewport";

import type { TWordColor } from "../enums/word-color.enum.ts";
import type { ITextPress, ITyped, ITypingField } from "../types/typing.type.ts";
import type { IWordColors } from "../types/words.type.ts";

import { worldToScreenRect } from "@satd/viewport";
import { flushSync } from "react-dom";
import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDialogStore } from "../../state/dialog.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { useWordsStore } from "../../state/words.state.ts";
import { readShownText } from "../typing/caret.helper.ts";
import { findCanvas } from "../utils/focus.ts";
import { getRulerInsets } from "../view/camera.helper.ts";
import { giveWordColor, readWordColors } from "./color.helper.ts";
import { goToDots, isInDots, travel } from "./field.helper.ts";
import { findWordsReach, findWordsRect, placeDots } from "./place.helper.ts";



/*
 * The row of dots over the words that are selected in a text that is typed on the canvas. What it shows is worked out once the letters are on the screen,
 * and it is rendered only as that changes. Where it stands is written to it straight from the stores, with every move of the view.
 */

/**
 * @description
 * What the row is for as long as one types in a text
 */
interface IFollowInit {

  /**
   * @description
   * The field behind the text
   */
  readonly field: ITypingField;

  /**
   * @description
   * The element of that field, which has the keyboard
   */
  readonly element: HTMLTextAreaElement;

  /**
   * @description
   * What the pointer does in the text
   */
  readonly press: Pick<ITextPress, "isSelecting">;

  /**
   * @description
   * Goes into the text again once it was left for a menu
   */
  readonly reopen: () => void;

  /**
   * @description
   * Called as the focus goes on from the row to something else than the text, which ends the typing
   *
   * @param heir - What took it, or null where nothing did
   */
  readonly onLeave: (heir: TNullable<EventTarget>) => void;
}

/**
 * @description
 * What follows the words of the text that is typed
 */
interface IFollowed extends IFollowInit {

  /**
   * @description
   * Work out what the row shows now
   */
  readonly update: () => void;
}

/**
 * @description
 * What was said of some words before a dot was pressed
 */
interface ITold {

  /**
   * @description
   * What was said
   */
  readonly note: string;

  /**
   * @description
   * The text the words are in
   */
  readonly text: string;

  /**
   * @description
   * Where they start in it
   */
  readonly start: number;

  /**
   * @description
   * Where they end
   */
  readonly end: number;
}

/**
 * @description
 * The words a dot colored while the pointer was on it, and how the canvas was looked at then
 */
interface IRested extends Pick<ITold, "end" | "start" | "text"> {

  /**
   * @description
   * The view of the canvas
   */
  readonly camera: ICamera;
}

/**
 * @description
 * What lies over the stage in a narrow window
 */
const PANEL = "[data-slot=panel]";

/**
 * @description
 * What the command menu is in
 */
const MENU = "[data-command-menu]";

/**
 * @description
 * The row, or null while it is not on the page
 */
let row: TNullable<HTMLElement> = null;

/**
 * @description
 * What follows the words, or null while nothing is typed
 */
let current: TNullable<IFollowed> = null;

/**
 * @description
 * What is said of the words that are selected, or was said before they got the color they have, or null where nothing was
 */
let told: TNullable<ITold> = null;

/**
 * @description
 * What the row stands still over although the words went to another line, or null while it goes along with them
 */
let rested: TNullable<IRested> = null;

/**
 * @description
 * Read what is selected, where that is anything and nothing is being composed in it
 *
 * @returns What is typed, or null while there are no words to color
 */
function readSelected(): TNullable<ITyped> {
  const { typed } = useTypingStore.getState();

  return typed === null || typed.start === typed.end || typed.composed !== null ? null : typed;
}

/**
 * @description
 * Find the TextDraw that is typed in
 *
 * @param typed - What is typed
 * @returns The TextDraw, or null once it is gone
 */
function findTyped(typed: ITyped): TNullable<ITextDraw> {
  return useDocumentStore.getState().history.present.state.textdraws.find(({ id }) => id === typed.id) ?? null;
}

/**
 * @description
 * Read what was said of some words
 *
 * @param selected - What is typed, with the words selected
 * @returns What was said, or null where nothing was
 */
function findTold(selected: ITyped): TNullable<ITold> {
  return told !== null && told.text === selected.text && told.start === selected.start && told.end === selected.end ? told : null;
}

/**
 * @description
 * Read what the row shows of the words that are selected now. What was said of them stays as they get a color: without it the row is smaller,
 * and the dot would be gone from under the pointer before it is pressed again.
 *
 * @returns What it shows, or null while there is nothing to color
 */
function readColors(): TNullable<IWordColors> {
  const selected = readSelected();
  const textdraw = selected === null ? null : findTyped(selected);
  const colors = selected === null || textdraw === null ? null : readWordColors(textdraw, [selected.start, selected.end]);

  if (selected === null || colors === null) {
    return null;
  }

  told = colors.note === null ? findTold(selected) : { note: colors.note, text: selected.text, start: selected.start, end: selected.end };

  return told === null ? colors : { ...colors, note: told.note };
}

/**
 * @description
 * Find what is seen of the stage: what the rulers leave of it, and the panels where they lie over it, and the keyboard of a tablet
 *
 * @returns The rectangle, in CSS pixels from the corner of the stage
 */
function findRoom(): IRect {
  const { options, stage } = useViewStore.getState();
  const { x, y } = getRulerInsets(options);
  const seen = window.visualViewport ?? null;
  const edges = Array.from(document.querySelectorAll(PANEL), panel => panel.getBoundingClientRect().left - stage.x);
  const right = Math.min(stage.width, ...edges.filter(edge => edge > 0));
  const bottom = seen === null ? stage.height : Math.min(stage.height, seen.offsetTop + seen.height - stage.y);

  return { x, y, width: right - x, height: bottom - y };
}

/**
 * @description
 * Check if the row stands still: a code parts a word for the game, and some of it can go to another line with a color. The next press is meant for the same dot.
 *
 * @param selected - What is typed, with the words selected, or null while none are
 * @returns True while nothing else was done since, false otherwise
 */
function isResting(selected: TNullable<ITyped>): boolean {
  return rested !== null && selected?.text === rested.text && selected.start === rested.start && selected.end === rested.end
    && useViewStore.getState().camera === rested.camera;
}

/**
 * @description
 * Have the row stand where the words are now. Out of view it is out of sight, and keeps the focus where it has it.
 */
export function placeRow(): void {
  const selected = readSelected();

  if (row === null || isResting(selected)) {
    return;
  }

  rested = null;

  const shown = selected === null ? null : readShownText();
  const [words, reach] = selected === null || shown === null
    ? []
    : [findWordsRect, findWordsReach].map(find => worldToScreenRect(useViewStore.getState().camera, find(shown, [selected.start, selected.end])));
  const place = words === undefined ? null : placeDots(words, { width: row.offsetWidth, height: row.offsetHeight }, findRoom(), reach);

  row.toggleAttribute("data-away", place === null);

  if (place !== null) {
    row.dataset.side = place.isUnder ? "bottom" : "top";
    row.style.transform = `translate(${place.x}px, ${place.y}px)`;
  }
}

/**
 * @description
 * Have the row go along with the words again once the pointer has left it. A finger leaves it with every press, and is as likely to come back to the same dot.
 *
 * @param event - The pointer leaving the row
 */
export function letRowGo(event: Pick<PointerEvent, "pointerType">): void {
  if (event.pointerType === "mouse") {
    rested = null;
    placeRow();
  }
}

/**
 * @description
 * Take the row once it is on the page, or note that it is gone
 *
 * @param element - The row, or null
 */
export function holdRow(element: TNullable<HTMLElement>): void {
  row = element;
  placeRow();
}

/**
 * @description
 * Have the row of dots follow the words that are selected in a text that is typed on the canvas. What a pointer selects has one once it is let go of.
 *
 * @param init - The field, what the pointer does, and what is told as the focus leaves the row
 * @returns Stops it, and given what took the focus, keeps the way to the row open while that is the command menu
 */
export function followWords(init: IFollowInit): (heir?: TNullable<EventTarget>) => void {
  const listening = new AbortController();
  const { signal } = listening;
  let isAsked = false;

  const goTo = (): void => goToDots(row);

  const update = (): void => {
    const colors = init.press.isSelecting() ? null : readColors();
    const { offer, retract, show } = useWordsStore.getState();

    // The row goes with the words, as where the browser selects nothing anymore after something was done again. The keys go back to the text before that.
    if (colors === null && isInDots(document.activeElement)) {
      init.element.focus({ preventScroll: true });
    }

    show(colors);

    if (colors === null) {
      retract(goTo);
    }
    else {
      offer(goTo);
    }
  };

  /**
   * @description
   * Work it out once the letters are on the screen, for it not to be in their way
   */
  const ask = (): void => {
    if (!isAsked) {
      isAsked = true;
      requestAnimationFrame(() => setTimeout(() => {
        isAsked = false;

        if (!signal.aborted) {
          update();
        }
      }));
    }
  };

  const followed: IFollowed = { ...init, update };

  const stops = [
    useTypingStore.subscribe(({ typed }, { typed: before }) => {
      // The caret comes and goes in between.
      if (typed?.text !== before?.text || typed?.start !== before?.start || typed?.end !== before?.end || typed?.composed !== before?.composed) {
        placeRow();
        ask();
      }
    }),
    useViewStore.subscribe(placeRow),
    useDocumentStore.subscribe(({ history }, before) => history.present !== before.history.present && ask()),
  ];

  window.addEventListener("pointerup", ask, { signal });
  window.addEventListener("pointercancel", ask, { signal });
  window.visualViewport?.addEventListener("resize", placeRow, { signal });
  current = followed;
  ask();

  return (heir = null) => {
    const { offer, retract, show } = useWordsStore.getState();
    // What is selected is asked for anew: the menu can be opened before the row came to show it.
    const isForMenu = heir instanceof Element && heir.closest(MENU) !== null;
    const left = isForMenu && readColors() !== null ? readSelected() : null;

    listening.abort();
    stops.forEach(stop => stop());
    told = null;
    rested = null;
    current = current === followed ? null : current;
    show(null);
    retract(goTo);

    if (left === null) {
      return;
    }

    // The menu takes the focus, and with that the typing is over. What is chosen in it goes into the text again, with the same words.
    const goBack = (): void => {
      init.reopen();

      if (useTypingStore.getState().typed?.id === left.id && current !== null) {
        const { field, update: updateNow } = current;

        field.select(left.start, left.end);
        // The row has to be there for the keys to go to it.
        // eslint-disable-next-line react/dom-no-flush-sync
        flushSync(updateNow);
        goToDots(row);
      }
    };

    const stop = useDialogStore.subscribe(({ menu }) => {
      if (!menu) {
        stop();
        queueMicrotask(() => retract(goBack));
      }
    });

    offer(goBack);
  };
}

/**
 * @description
 * Give the words that are selected on the canvas the color of a dot
 *
 * @param dot - The dot
 */
export function pickOnCanvas(dot: TWordColor): void {
  const selected = readSelected();
  const textdraw = selected === null ? null : findTyped(selected);
  const { colors, show } = useWordsStore.getState();

  if (current === null || selected === null || textdraw === null || colors === null) {
    return;
  }

  const { element, field } = current;
  const { end, said, start, text, wasOn } = giveWordColor(textdraw, [selected.start, selected.end], dot);

  if (text === null) {
    show({ ...colors, note: said });
  }
  else {
    const known = findTold(selected);

    told = known === null ? null : { ...known, text, start, end };
    rested = row?.matches(":hover") === true ? { text, start, end, camera: useViewStore.getState().camera } : null;
    field.put(text, start, end);
  }

  // With the keys on the dot that is on from now on, it is said there. One that was on already has nothing else to say, and neither has one that the row shows as on still.
  if (text === null || document.activeElement === element || wasOn || colors.on === dot) {
    useAnnounceStore.getState().say(said);
  }
}

/**
 * @description
 * Give the keys back to the text, with the words selected as they are
 */
export function leaveRow(): void {
  current?.element.focus({ preventScroll: true });
}

/**
 * @description
 * Have the canvas move for a wheel that is turned over the row as it does beside it: the row goes along with the words, and can come under a pointer
 * that stands still in the middle of that
 *
 * @param event - The turn of the wheel
 */
export function passWheel(event: WheelEvent): void {
  findCanvas()?.dispatchEvent(new WheelEvent("wheel", event));
}

/**
 * @description
 * Take back what was done last in the text, or do it again, from the row
 *
 * @param isRedo - Whether it is done again
 */
export function travelOnCanvas(isRedo: boolean): void {
  if (current !== null) {
    travel(current.element, isRedo);
  }
}

/**
 * @description
 * End the typing as the focus goes on from the row to something else than the text. A window that loses the keyboard leaves it where it is.
 *
 * @param heir - What takes the focus, or null where nothing does
 */
export function blurRow(heir: TNullable<EventTarget>): void {
  if (current !== null && heir !== current.element && !isInDots(heir) && !isInDots(document.activeElement)) {
    current.onLeave(heir);
  }
}
