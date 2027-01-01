import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";
import type { IPoint } from "@satd/viewport";

import type { ITextPress, ITypingAim } from "../types/typing.type.ts";

import { undo } from "@satd/history";
import { t } from "@satd/language";
import { isTextFont } from "@satd/model";
import { worldToScreenRect } from "@satd/viewport";
import { useAnnounceStore } from "../../state/announce.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { usePrefabStore } from "../../state/prefab.state.ts";
import { useProjectStore } from "../../state/project.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { awaitFocus } from "../command-menu/field.helper.ts";
import { CARET_BLINK, KEYBOARD_HEIGHT } from "../consts/typing.const.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { isTouching } from "../move/snapping.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { onceChanged } from "../utils/at-once.ts";
import { findCanvas } from "../utils/focus.ts";
import { getRulerInsets } from "../view/camera.helper.ts";
import { followWords } from "../words/canvas.helper.ts";
import { isInDots } from "../words/field.helper.ts";
import { forgetWidths, placeField, revealCaret } from "./caret.helper.ts";
import { createTypingField } from "./field.helper.ts";
import { describeTyping } from "./hint.helper.ts";
import { canTypeOn, holdsLineEnd, removeField, typeOn } from "./open.helper.ts";
import { createTextPress } from "./press.helper.ts";
import { readShownDocument } from "./shown.helper.ts";



/*
 * One stay in a text that is typed right on the canvas: from the moment its field is there until the field loses the focus to something else in the page.
 * There is no other end to it. What ends it with a key gives the focus to the canvas.
 */

/**
 * @description
 * What gives the focus back as it closes
 */
const DIALOG = "[role=dialog], [role=alertdialog]";

/**
 * @description
 * The stay that goes on, or null while nothing is typed
 */
let current: TNullable<{ readonly press: ITextPress; readonly end: () => void }> = null;

/**
 * @description
 * Find a TextDraw of a document
 *
 * @param id - Its id
 * @param document - The document, which is the one there is now unless given
 * @returns The TextDraw, or null when the document has none of it
 */
function findTextDraw(id: string, document: IDocument = useDocumentStore.getState().history.present.state): TNullable<ITextDraw> {
  return document.textdraws.find(textdraw => textdraw.id === id) ?? null;
}

/**
 * @description
 * Check if any of a TextDraw is in view. The canvas stays where it is as such a one is gone into, whatever of it sticks out.
 *
 * @param id - The id of the TextDraw
 * @returns True if some of it is, false otherwise
 */
function isInView(id: string): boolean {
  const { camera, options, stage } = useViewStore.getState();
  const insets = getRulerInsets(options);
  const textdraw = readShownDocument().textdraws.find(other => other.id === id);

  return textdraw !== undefined
    && isTouching({ ...insets, width: stage.width - insets.x, height: stage.height - insets.y }, worldToScreenRect(camera, getTextDrawBounds(textdraw, readScreenLayout())));
}

/**
 * @description
 * Create what has the caret come and go. It stands still while the window has not the keyboard, and where the system asks for less motion.
 *
 * @returns Starts anew with a caret that shows, and stops
 */
function createBlink(): { readonly start: () => void; readonly stop: () => void } {
  let timer: TNullable<ReturnType<typeof setInterval>> = null;

  const stop = (): void => {
    clearInterval(timer ?? undefined);
    timer = null;
  };

  return {
    stop,

    start(): void {
      stop();

      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || useTypingStore.getState().typed?.isActive === false) {
        return;
      }

      timer = setInterval(() => {
        const { show, typed } = useTypingStore.getState();

        if (typed !== null) {
          show({ ...typed, isLit: !typed.isLit });
        }
      }, CARET_BLINK);
    },
  };
}

/**
 * @description
 * Create what has everything around the canvas wait until a letter is on the screen. The panels are kept as they are, as they stay through a drag:
 * all of them would be worked out first otherwise. They and the status bar follow right after the frame the letter shows in.
 *
 * @returns Keeps the panels as they are, has all of it follow after the next frame, and has the panels do so at once
 */
function createFollowers(): { readonly hold: () => void; readonly follow: () => void; readonly settle: () => void } {
  let isHeld = false;
  let isAsked = false;

  const settle = (): void => {
    if (isHeld) {
      isHeld = false;
      useToolStore.getState().hold(null);
    }
  };

  const follow = (): void => {
    if (isAsked) {
      return;
    }

    isAsked = true;
    requestAnimationFrame(() => setTimeout(() => {
      const { tell, typed } = useTypingStore.getState();

      isAsked = false;
      settle();
      tell(typed === null ? null : describeTyping(typed));
    }));
  };

  return {
    follow,
    settle,

    hold(): void {
      const { held, hold } = useToolStore.getState();

      if (held === null) {
        isHeld = true;
        hold(useDocumentStore.getState());
        follow();
      }
    },
  };
}

/**
 * @description
 * Type a text right on the canvas, in a field that stands there already and has the focus. It goes on until the field loses the focus to something else in the page,
 * and ends with a key, and as the TextDraw is gone, hidden, no text or not selected anymore, what is typed goes nowhere, or its project is not the one on the screen.
 * Everything typed is in the document at once, and all of a stay is one step there. Where the text is what it was there is none.
 *
 * @param aim - The text
 * @param element - The field
 * @param stay - What tells the changes of this stay from all others, for them to be one step. What was typed in the field until now is part of it.
 */
export function beginTyping(aim: ITypingAim, element: HTMLTextAreaElement, stay: string): void {
  const { isOpen = () => true, textdraw: { id } } = aim;
  const canvas = findCanvas();

  current?.end();

  if (canvas === null) {
    return;
  }

  const project = useProjectStore.getState().id;
  const blink = createBlink();
  const followers = createFollowers();
  const stops: Array<() => void> = [blink.stop];
  let isOver = false;
  // What took the focus as it ended, or null while it goes on and where a key ended it.
  let taker: TNullable<EventTarget> = null;

  /**
   * @description
   * Take the step of this stay back where the text is what it was before that step: nothing was typed in the end. It is done as soon as that is so, and not once one is done,
   * for what hangs on it to be what it was as well: a ring that said how full it is says so again, and a copy of a prefab has the text from there.
   * What it was as one went in does not tell: the text may have been changed by something else since, as by an undo of the document.
   */
  const dropIdleStep = (): void => {
    const { history, take } = useDocumentStore.getState();
    const before = undo(history);

    if (history.mergeKey === stay && findTextDraw(id, before.present.state)?.text === findTextDraw(id)?.text) {
      take({ ...before, future: [] });
    }
  };

  const end = (): void => {
    if (isOver) {
      return;
    }

    isOver = true;
    current = null;
    stops.forEach(stop => stop());
    useTypingStore.getState().show(null);
    useTypingStore.getState().tell(null);
    dropIdleStep();
    followers.settle();
    removeField(element);
  };

  /**
   * @description
   * End it, with the keys for the canvas from then on
   */
  const leave = (): void => {
    canvas.focus({ preventScroll: true });
    // A window that has not the keyboard tells no field that it was left.
    end();
    element.remove();
  };

  /**
   * @description
   * End it as something else in the page has the focus. The row of dots is of the text, and is none of that.
   *
   * @param heir - What took it, or null where nothing did
   */
  const leaveFor = (heir: TNullable<EventTarget>): void => {
    if (isInDots(heir)) {
      return;
    }

    taker = heir;
    end();

    // A dialog gives the focus back to what had it, which is gone by then.
    if (heir instanceof Element && heir.closest(DIALOG) !== null) {
      awaitFocus(canvas);
    }
  };

  forgetWidths();

  const field = createTypingField({
    aim,
    element,
    stay,
    onType: followers.hold,

    onRead(): void {
      dropIdleStep();
      blink.start();
      followers.follow();
    },

    onEnd: leaveFor,

    onLeave(): void {
      leave();
      useAnnounceStore.getState().say(t("typing.doneTypingNameIsSelected", { name: aim.name }));
    },
  });

  const press = createTextPress(field, canvas);

  /**
   * @description
   * Go into the text again once it was left for a menu, where it is still there
   */
  const reopen = (): void => {
    const textdraw = findTextDraw(id);

    if (textdraw !== null && canTypeOn(textdraw) && isOpen()) {
      typeOn({ ...aim, textdraw });
    }
  };

  const unfollow = followWords({ field, element, press, reopen, onLeave: leaveFor });

  /**
   * @description
   * Follow what else becomes of the text, and have the field stand at the caret wherever that is now
   */
  const follow = onceChanged((): void => {
    const { hidden, selection } = useDocumentStore.getState();
    const textdraw = findTextDraw(id);

    if (isOver) {
      return;
    }

    // An undo of the document selects what was selected then. What is typed goes to what is selected, and to nothing else.
    if (textdraw === null || useProjectStore.getState().id !== project || hidden.has(id) || !selection.includes(id) || !isTextFont(textdraw.font) || holdsLineEnd(textdraw.text) || !isOpen()) {
      leave();
    }
    else if (textdraw.text !== field.readText()) {
      field.take(textdraw.text);
    }
    else {
      placeField(element);
    }
  });

  /**
   * @description
   * Show the caret again as the keyboard of a tablet comes up, which it does after the field has the focus, and can cover it
   */
  const onResize = (): void => {
    if (window.innerHeight - (window.visualViewport?.height ?? window.innerHeight) > KEYBOARD_HEIGHT) {
      revealCaret();
    }
  };

  window.visualViewport?.addEventListener("resize", onResize);

  stops.push(
    () => window.visualViewport?.removeEventListener("resize", onResize),
    press.dispose,
    () => unfollow(taker),
    field.dispose,
    useDocumentStore.subscribe(({ hidden, history, selection }, before) => (history.present !== before.history.present || hidden !== before.hidden || selection !== before.selection) && follow()),
    useProjectStore.subscribe(({ id: open }, before) => open !== before.id && follow()),
    useGameStore.subscribe(({ data }, before) => data !== before.data && follow()),
    // The copies follow one that is changed a moment after it is known.
    usePrefabStore.subscribe(({ prefabs }, before) => prefabs.length < before.prefabs.length && follow()),
    useViewStore.subscribe(({ camera, screen, stage }, before) => (camera !== before.camera || screen !== before.screen || stage !== before.stage) && follow()),
  );

  current = { press, end };
  field.refresh();
  // It can be gone by now, as with an undo before what shows it was there.
  follow();

  if (current !== null && !isInView(id)) {
    revealCaret();
  }
}

/**
 * @description
 * Take a press of the main button on the canvas, if it is in the text that is typed there
 *
 * @param event - The pointer going down
 * @param place - Where, in CSS pixels from the corner of the stage
 * @returns True if it is taken, false where it is for something else
 */
export function pressText(event: PointerEvent, place: IPoint): boolean {
  return current?.press.press(event, place) ?? false;
}

/**
 * @description
 * Check if a place of the stage is over the text that is typed there
 *
 * @param place - The place, in CSS pixels from the corner of the stage
 * @returns True if it is, false where it is not, and while nothing is typed
 */
export function isOverText(place: IPoint): boolean {
  return current?.press.isOver(place) ?? false;
}

/**
 * @description
 * Let go of a press that selects in the text, as when a second finger goes down to move the canvas
 */
export function releaseText(): void {
  current?.press.release();
}
