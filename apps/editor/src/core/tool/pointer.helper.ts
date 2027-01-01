import type { TNullable } from "@eoussama/core";
import type { IGuide, TAxis, THandle } from "@satd/snap";
import type { IPoint } from "@satd/viewport";

import type { TStageTool } from "../enums/stage-tool.enum.ts";
import type { TToolKind } from "../enums/tool-kind.enum.ts";
import type { ISelected } from "../types/selected.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";
import type { IDragKeys, IToolDrag, TTool } from "../types/tool.type.ts";
import type { IEdgePan } from "./edge-pan.helper.ts";
import type { IPick, IPickedPlace } from "./pick.helper.ts";

import { EMemberKind, EOwnField } from "@satd/model";
import { EAxis } from "@satd/snap";
import { screenToWorld } from "@satd/viewport";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGuideStore } from "../../state/guide.state.ts";
import { useHoverStore } from "../../state/hover.state.ts";
import { useSampleStore } from "../../state/sample.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useTypingStore } from "../../state/typing.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { runCommand } from "../commands/command.helper.ts";
import { editNewPieceText, getPieceTextLabel } from "../commands/edit-content.command.ts";
import { takesKeys } from "../commands/shortcut.helper.ts";
import { GUIDE_REACH, GUIDE_TOUCH_REACH, RULER_TOUCH_SLACK } from "../consts/guide.const.ts";
import { SAMPLE_PART, TYPING_PART } from "../consts/part.const.ts";
import { DRAG_SLOP, HANDLE_REACH, HANDLE_TOUCH_REACH, SECOND_CLICK_TIME } from "../consts/stage.const.ts";
import { DRAW_CURSOR, ZOOM_CURSORS } from "../consts/tool.const.ts";
import { NEXT_CLICK_TIME } from "../consts/typing.const.ts";
import { isSameSelection } from "../document/selection.helper.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EStageTool } from "../enums/stage-tool.enum.ts";
import { EToolKind } from "../enums/tool-kind.enum.ts";
import { findInside, toThings, withAdded } from "../group/reach.helper.ts";
import { getSelectedUnits, readUnitText, selectUnits, toTextDrawUnit, toUnitText } from "../group/unit.helper.ts";
import { readGuideList } from "../guide/change.helper.ts";
import { findGuide } from "../guide/guide.helper.ts";
import { findRuler } from "../guide/place.helper.ts";
import { findLabelAt } from "../piece/label.helper.ts";
import { findCopyTextAt } from "../prefab/text.helper.ts";
import { isSampleKey } from "../sample/tool.helper.ts";
import { findHandleAt, HANDLE_CURSORS, toStageRect } from "../stage/handle.helper.ts";
import { toCopyAim } from "../typing/aim.helper.ts";
import { canTypeOn, typeOn } from "../typing/open.helper.ts";
import { noteAltUsed } from "../utils/alt-key.ts";
import { isMainHeld, isMainPress } from "../utils/press.ts";
import { isUnderRuler } from "../view/camera.helper.ts";
import { readViewMode } from "../view/mode.helper.ts";
import { createEdgePan } from "./edge-pan.helper.ts";
import { createGuideDrag, GUIDE_CURSORS } from "./guide-drag.helper.ts";
import { findGuideAt } from "./guide-pick.helper.ts";
import { isDrawTool } from "./kind.helper.ts";
import { createMarqueeDrag } from "./marquee-drag.helper.ts";
import { createMoveDrag } from "./move-drag.helper.ts";
import { isSamePlace, isSecondClick, pickOnClick, pickOnPress } from "./pick.helper.ts";
import { createPutDrag, putDrawn } from "./put.helper.ts";
import { createResizeDrag } from "./resize-drag.helper.ts";
import { createScaleDrag } from "./scale-drag.helper.ts";
import { findStack } from "./stack.helper.ts";
import { readHandled, readHeld } from "./subject.helper.ts";
import { createZoomDrag, zoomAt } from "./zoom-drag.helper.ts";



/**
 * @description
 * A press of the main button on the canvas, which becomes a click or a drag
 */
interface IPress {

  /**
   * @description
   * The pointer that pressed
   */
  readonly pointer: number;

  /**
   * @description
   * Whether it is a finger or a pen
   */
  readonly isHand: boolean;

  /**
   * @description
   * Where it pressed, in CSS pixels from the corner of the stage
   */
  readonly place: IPoint;

  /**
   * @description
   * Where it pressed, in world units
   */
  readonly point: IPoint;

  /**
   * @description
   * The handle it pressed, or null when it pressed none
   */
  readonly handle: TNullable<THandle>;

  /**
   * @description
   * The axis the guides are on that come out of the ruler it pressed, or null when it pressed none
   */
  readonly ruler: TNullable<TAxis>;

  /**
   * @description
   * The guide it pressed, or null when it pressed none
   */
  readonly guide: TNullable<IGuide>;

  /**
   * @description
   * The guide that was selected before it, or null when none was
   */
  readonly previousGuide: TNullable<string>;

  /**
   * @description
   * What it draws or puts on the canvas, or null when no tool was taken up that does
   */
  readonly draws: TNullable<TToolKind>;

  /**
   * @description
   * The tool it is for that draws nothing, or null when none is taken up
   */
  readonly stageTool: TNullable<TStageTool>;

  /**
   * @description
   * What the press selected, each TextDraw and each group as toUnitText writes it
   */
  readonly pick: IPick;

  /**
   * @description
   * The ids of the TextDraws under it, from the one on top down
   */
  readonly stack: ReadonlyArray<string>;

  /**
   * @description
   * What a press there takes of them, the group around some of them as one, from the one on top down
   */
  readonly things: ReadonlyArray<string>;

  /**
   * @description
   * Whether a key that adds to what is selected was held
   */
  readonly adds: boolean;

  /**
   * @description
   * What was selected before it
   */
  readonly previous: ISelected;

  /**
   * @description
   * The same thing by thing, each TextDraw and each group as toUnitText writes it
   */
  readonly selected: ReadonlyArray<string>;
}

/**
 * @description
 * No key held
 */
const NO_KEYS: IDragKeys = { shift: false, alt: false, mod: false };

/**
 * @description
 * The keys that change what a drag does while they are held, as a browser names them
 */
const DRAG_KEYS: ReadonlyArray<string> = ["Shift", "Alt", "Control", "Meta"];

/**
 * @description
 * Read the keys that change what a drag does
 *
 * @param event - What tells which keys are held
 * @returns The keys
 */
function readKeys(event: Pick<MouseEvent, "shiftKey" | "altKey" | "ctrlKey" | "metaKey">): IDragKeys {
  return { shift: event.shiftKey, alt: event.altKey, mod: event.ctrlKey || event.metaKey };
}

/**
 * @description
 * Tell which key is pressed or let go of. On Linux Alt says that it is Meta while Shift is held.
 *
 * @param event - The key going down or up
 * @returns The key, as a browser names it
 */
function getKeyName(event: KeyboardEvent): string {
  return event.key === "Meta" && event.code.startsWith("Alt") ? "Alt" : event.key;
}

/**
 * @description
 * Read the keys that change what a drag does as one of them is pressed or let go of. That one is told by which of the two it is:
 * Firefox on Linux often says of a key that goes down that it is not held yet, and of one that is let go of that it still is.
 *
 * @param event - One of the keys going down or up
 * @returns The keys that are held from then on
 */
function readKeysAfter(event: KeyboardEvent): IDragKeys {
  const { ctrlKey, metaKey, type } = event;
  const isDown = type === "keydown";
  const keys = readKeys(event);

  switch (getKeyName(event)) {
    case "Shift":
      return { ...keys, shift: isDown };

    case "Alt":
      return { ...keys, alt: isDown };

    case "Control":
      return { ...keys, mod: isDown || metaKey };

    case "Meta":
      return { ...keys, mod: isDown || ctrlKey };

    default:
      return keys;
  }
}

/**
 * @description
 * Tell the cursor a tool that is taken up has while nothing is dragged with it
 *
 * @param tool - The tool, or null for none
 * @param keys - The keys that are held
 * @returns The cursor, as CSS names it
 */
function getToolCursor(tool: TNullable<TTool>, keys: IDragKeys): string {
  if (tool !== EStageTool.ZOOM) {
    return DRAW_CURSOR;
  }

  return keys.alt ? ZOOM_CURSORS.out : ZOOM_CURSORS.in;
}

/**
 * @description
 * Check if a text is typed right on the canvas, where Alt is a key that types and measures nothing
 *
 * @returns True if one is, false otherwise
 */
function isTyping(): boolean {
  return useTypingStore.getState().typed !== null;
}

/**
 * @description
 * Check if what is down is a finger or a pen, which covers what is under it or shows nothing of where it is
 *
 * @param event - What tells of it
 * @returns True if it is, false for a mouse
 */
function isHandHeld(event: PointerEvent): boolean {
  return event.pointerType === "touch" || event.pointerType === "pen";
}

/**
 * @description
 * Check if a press with Control or Command held takes a TextDraw out of a group for itself
 *
 * @param stack - The ids of the TextDraws under the press, from the one on top down
 * @returns True if the one on top is in a group, false otherwise
 */
function isOnGrouped(stack: ReadonlyArray<string>): boolean {
  return useDocumentStore.getState().history.present.state.textdraws.some(({ group, id }) => id === stack[0] && group !== null);
}

/**
 * @description
 * Find the handle a place of the stage is on, of the ones around what is selected, which has none while a text is typed there
 *
 * @param place - The place, in CSS pixels from the corner of the stage
 * @param reach - How far from its middle a handle is grabbed, in CSS pixels
 * @returns The handle, or null when the place is on none
 */
function findHandle(place: IPoint, reach: number): TNullable<THandle> {
  const { camera, options } = useViewStore.getState();
  const handled = isUnderRuler(place, options) || isTyping() ? null : readHandled();

  return handled === null ? null : findHandleAt(toStageRect(handled.rect, readViewMode(), camera), handled.handles, place, reach);
}

/**
 * @description
 * Find what a press takes that lies over the TextDraws and is none of theirs: a ruler, which a guide comes out of, or a guide.
 * A finger takes either from further away, a ruler only where it is on nothing else. A press that adds to what is selected is for a TextDraw
 * wherever there is one.
 *
 * @param place - The place, in CSS pixels from the corner of the stage
 * @param isTouch - Whether a finger presses there
 * @param adds - Whether a key that adds to what is selected is held
 * @returns The axis of the ruler and the guide, each null when the press is on none
 */
function findOver(place: IPoint, isTouch: boolean, adds: boolean): Pick<IPress, "guide" | "ruler"> {
  const { options } = useViewStore.getState();
  const hasTool = useToolStore.getState().tool !== null;
  const ruler = findRuler(place, options);

  if (ruler !== null || hasTool || findHandle(place, isTouch ? HANDLE_TOUCH_REACH : HANDLE_REACH) !== null) {
    return { ruler, guide: null };
  }

  const near = isTouch ? findRuler(place, options, RULER_TOUCH_SLACK) : null;

  if (near !== null && findStack(place).length === 0) {
    return { ruler: near, guide: null };
  }

  const guide = findGuideAt(place, isTouch ? GUIDE_TOUCH_REACH : GUIDE_REACH);

  return { ruler: null, guide: guide !== null && adds && findStack(place).length > 0 ? null : guide };
}

/**
 * @description
 * Take a tap on a handle for one on what lies there. A finger reaches a handle from so far off that it covers most of a small TextDraw,
 * and what it wants of the handle is to drag it.
 *
 * @param press - The press on the handle, which was let go of in the same place
 * @returns The same press on what lies there, or null when nothing does
 */
function aimBelow(press: IPress): TNullable<IPress> {
  const stack = findStack(press.place);
  const things = toThings(stack, false);

  return things.length === 0 ? null : { ...press, handle: null, stack, things, pick: pickOnPress(things, press.selected, press.adds, readHeld(things)) };
}

/**
 * @description
 * Go on from something that was drawn or put there: the tool is put down, as it does that once, and a text takes what is typed next as its own,
 * and so do a button and a window that are ready-made
 *
 * @param kind - What was drawn or put there, which is selected
 */
export function finishDrawing(kind: TToolKind): void {
  useToolStore.getState().take(null);

  if (kind === EToolKind.TEXT) {
    runCommand(ECommand.EDIT_CONTENT);
  }
  else if (kind === EToolKind.PREFAB) {
    editNewPieceText();
  }
}

/**
 * @description
 * Make the canvas a place to work on: selecting, moving, resizing and drawing with the pointer.
 * Every handler changes a store and nothing else, so what is drawn follows on the next frame.
 *
 * - While a tool is taken up that draws, a drag draws a TextDraw over whatever is there, and a click puts one of the usual size there. A prefab is put there by either.
 *   The tool is put down with that, and a drag that is given up leaves it taken up.
 * - While the tool that zooms is taken up, a click zooms in there, and out with Alt held, and a drag draws a frame the view is filled with. It stays taken up.
 * - While the color picker is taken up, a click takes the color there, and so does a finger or a pen where it is lifted.
 * - A click selects the TextDraw on top, and a click on nothing selects nothing. With Shift, Control or Command it adds
 *   the TextDraw or takes it out. A second click right after it in the same place, with nothing in between, reaches the TextDraw below,
 *   and a double click changes what the TextDraw shows: it goes into a text, and opens what picks a sprite, a model or the color of a box.
 * - While a text is typed there, a press in it is for its caret and what is selected in it (core/typing/press.helper.ts). Any other ends the typing, and does what it does.
 * - A TextDraw in a group is clicked as that group, which a double click goes into: it selects what is right in it there, another group or the TextDraw.
 *   What stands in the same group is clicked by itself from then on (core/group/reach.helper.ts). With Control or Command a click takes the TextDraw itself
 *   at once, in place of what is selected, or beside it with Shift too.
 * - What is ready-made is one thing: a double click right on its words goes into those at once, and it stays selected as one. Anywhere else it goes into it, as into any group.
 * - A drag of what is selected moves it, a drag of a handle resizes it, and a drag on nothing draws a rectangle that selects.
 * - A drag out of a ruler makes a guide, whatever tool is taken up. A drag of a guide moves it, and a click on one selects it. A second click right after it
 *   reaches the TextDraw below, and a double click has its number typed.
 *   What the keys held with a drag do is told where each drag is made. A key pressed or let go of in the middle counts at once.
 * - Escape gives a drag up, and leaves everything as it was. The other keys do nothing while a drag goes on.
 * - Nothing around the canvas renders while a drag goes on. The numbers it changes are written where they show,
 *   and the panels show the rest of what it did once it ends.
 * - A drag that is held at the edge of the stage, or past it, pans the canvas that way.
 * - When the camera moves in the middle of a drag, by that or by the wheel, what is dragged stays under the pointer.
 * - Another button pressed in the middle of a press does nothing, and opens no menu over it.
 * - While Alt is held and nothing is pressed, how far what is selected is from what is pointed at shows (core/stage/distance.helper.ts).
 * - The cursor says what a press would do where the pointer is.
 *
 * A press that pans the canvas never comes here: the navigation takes it first, and keeps it.
 * A finger works as the mouse does, until a second one goes down: the two then move the canvas, and what the first began is given up.
 *
 * @param container - The stage
 * @returns Stops the listening
 */
export function attachPointer(container: HTMLElement): () => void {
  const fingers = new Set<number>();
  let press: TNullable<IPress> = null;
  let drag: TNullable<IToolDrag> = null;
  let edge: TNullable<IEdgePan> = null;
  let clicked: TNullable<IPress> = null;
  let picked: TNullable<IPickedPlace> = null;
  let guided: TNullable<{ readonly id: string; readonly place: IPoint; readonly time: number }> = null;
  let last: IPoint = { x: 0, y: 0 };
  let keys = NO_KEYS;

  /**
   * @description
   * Take which keys are held. What the pointer is over goes by them too.
   *
   * @param next - The keys
   */
  const setKeys = (next: IDragKeys): void => {
    keys = next;
    useToolStore.getState().setDeep(next.mod);
  };

  /**
   * @description
   * Say with the cursor what a press would do where the pointer is, or what the drag that goes on does
   */
  const refresh = (): void => {
    const { point, tool } = useToolStore.getState();
    const { position } = useCursorStore.getState();
    const ruler = drag !== null || position === null ? null : findRuler(position, useViewStore.getState().options);

    if (position !== null && press === null && TYPING_PART.get()?.isOverText(position) === true) {
      point("text", null);

      return;
    }

    if (ruler !== null) {
      point(GUIDE_CURSORS[ruler], null);

      return;
    }

    if (drag !== null || tool !== null) {
      point(drag?.cursor(keys) ?? getToolCursor(tool, keys), null);

      return;
    }

    const handle = position === null ? null : findHandle(position, HANDLE_REACH);
    const guide = findGuide(readGuideList(), useGuideStore.getState().hovered);

    if (handle !== null) {
      point(HANDLE_CURSORS[handle], handle);
    }
    else if (position !== null && guide !== null) {
      point(GUIDE_CURSORS[guide.axis], null);
    }
    else {
      const { group, id } = useHoverStore.getState();

      point(position !== null && (id !== null || group !== null) ? keys.alt ? "copy" : "move" : "", null);
    }
  };

  /**
   * @description
   * Take the drag to where the pointer was last, with the camera and the keys as they are
   */
  const follow = (): void => {
    drag?.move(screenToWorld(useViewStore.getState().camera, last), keys);
    refresh();
  };

  /**
   * @description
   * Let go of the press and of the drag it became
   *
   * @param keeps - Whether what the drag did is kept
   */
  const release = (keeps: boolean): void => {
    const ended = drag;
    const drawn = keeps && drag !== null ? press?.draws ?? null : null;

    edge?.stop();
    edge = null;
    drag = null;
    press = null;
    useSampleStore.getState().touch(null);

    if (keeps) {
      ended?.end();
    }
    else {
      ended?.cancel();
    }

    if (ended !== null) {
      useToolStore.getState().hold(null);
    }

    // What the panels are asked for is asked once they show what was drawn.
    if (drawn !== null) {
      finishDrawing(drawn);
    }

    refresh();
  };

  /**
   * @description
   * Find where an event happened on the stage
   *
   * @param event - The event
   * @returns The place, in CSS pixels from the corner of the stage
   */
  const locate = (event: MouseEvent): IPoint => {
    const bounds = container.getBoundingClientRect();

    return { x: event.clientX - bounds.x, y: event.clientY - bounds.y };
  };

  /**
   * @description
   * Have the color picker point where a finger or a pen is that is down with it. Where a mouse is it knows from the store of the cursor.
   *
   * @param event - The finger or the pen going down or moving
   */
  const aimByHand = (event: PointerEvent): void => {
    if (press?.stageTool === EStageTool.COLOR && isHandHeld(event)) {
      useSampleStore.getState().touch(locate(event));
    }
  };

  /**
   * @description
   * Press what is under the pointer: a ruler, a handle, a guide, a TextDraw or nothing. A tool that is taken up presses on nothing of it, and what is selected
   * stays so until something is drawn. So it does as a ruler is pressed, until a guide has come out of it.
   *
   * @param event - The pointer going down
   */
  const onPointerDown = (event: PointerEvent): void => {
    const isTouch = event.pointerType === "touch";

    if (isTouch) {
      fingers.add(event.pointerId);
    }

    if (fingers.size > 1) {
      release(false);
      TYPING_PART.get()?.releaseText();

      return;
    }

    const place = locate(event);

    if (press !== null || !isMainPress(event) || (isTouch && useViewStore.getState().hand)) {
      return;
    }

    if (TYPING_PART.get()?.pressText(event, place) === true) {
      clicked = null;

      return;
    }

    const { guide, ruler } = findOver(place, isTouch, event.shiftKey || event.ctrlKey || event.metaKey);
    // The handles show again once the typing has ended, which is with this very press. It was for what shows there now.
    const hasHandles = !isTyping();

    // The corner where the rulers meet is there for nothing.
    if (ruler === null && isUnderRuler(place, useViewStore.getState().options)) {
      return;
    }

    // A field that is being typed in is left first, so that what was typed goes to the TextDraws it was typed for
    // and not to the ones this press selects. It is left for the canvas, so that what waits in it for something still on its way does not take the keys back later.
    if (document.activeElement instanceof HTMLInputElement || document.activeElement instanceof HTMLTextAreaElement) {
      container.focus({ preventScroll: true });
    }

    const { selectedGroups, selection } = useDocumentStore.getState();
    const selected = getSelectedUnits().map(toUnitText);

    setKeys(readKeys(event));
    last = place;

    const tool = ruler === null ? useToolStore.getState().tool : null;
    const draws = isDrawTool(tool) ? tool : null;
    const stageTool = isDrawTool(tool) ? null : tool;
    const handle = tool === null && ruler === null && hasHandles ? findHandle(place, isTouch ? HANDLE_TOUCH_REACH : HANDLE_REACH) : null;
    const isPick = tool === null && handle === null && ruler === null && guide === null;
    const { select: selectGuide, selected: previousGuide } = useGuideStore.getState();
    const stack = isPick ? findStack(place) : [];
    const things = toThings(stack, keys.mod);
    // With Control or Command a TextDraw is taken out of its group for itself. One that is in none is added, as with Shift.
    const adds = keys.shift || (keys.mod && !isOnGrouped(stack));
    const pick = isPick ? pickOnPress(things, selected, adds, readHeld(things)) : { found: null, wasSelected: true, selection: selected };

    press = {
      pointer: event.pointerId,
      isHand: isHandHeld(event),
      place,
      point: screenToWorld(useViewStore.getState().camera, place),
      ruler,
      guide,
      previousGuide,
      handle,
      draws,
      stageTool,
      pick,
      stack,
      things,
      adds,
      previous: { selection, selectedGroups },
      selected,
    };
    clicked = null;
    container.setPointerCapture(event.pointerId);
    aimByHand(event);

    if (ruler === null && stageTool === null) {
      selectGuide(guide?.id ?? null);
    }

    if (guide === null && pick.selection !== selected) {
      const added = pick.found === null || !adds ? null : readUnitText(pick.found);
      const units = pick.selection.map(readUnitText);

      selectUnits(added === null ? units : withAdded(useDocumentStore.getState().history.present.state, units, added));
    }

    refresh();
  };

  /**
   * @description
   * Begin the drag a press becomes, by what was pressed
   *
   * @param from - The press
   * @returns The drag, or null when what was pressed cannot be dragged
   */
  const begin = (from: IPress): TNullable<IToolDrag> => {
    const { hold } = useToolStore.getState();

    if (from.stageTool !== null) {
      return from.stageTool === EStageTool.ZOOM ? createZoomDrag(from.point) : null;
    }

    hold(useDocumentStore.getState());

    if (from.ruler !== null || from.guide !== null) {
      return createGuideDrag(from.point, from.guide?.axis ?? from.ruler ?? EAxis.X, from.guide);
    }

    const begun = from.draws !== null
      ? createPutDrag(from.point, from.draws)
      : from.handle !== null
        ? createResizeDrag(from.point, from.handle) ?? createScaleDrag(from.point, from.handle)
        : from.pick.found === null
          ? createMarqueeDrag(from.point, from.previous)
          : createMoveDrag(from.point, from.stack.find(id => toThings([id], false)[0] === from.pick.found) ?? from.stack[0] ?? "");

    if (begun === null) {
      hold(null);
    }

    return begun;
  };

  /**
   * @description
   * Follow the pointer: turn the press into a drag once it has gone far enough, and move the drag on
   *
   * @param event - The pointer moving
   */
  const onPointerMove = (event: PointerEvent): void => {
    if (press === null) {
      setKeys(readKeys(event));
      useToolStore.getState().setMeasuring(event.altKey && event.buttons === 0 && event.pointerType !== "touch" && !isTyping());
      refresh();

      return;
    }

    if (press.pointer !== event.pointerId) {
      return;
    }

    setKeys(readKeys(event));
    last = locate(event);
    aimByHand(event);

    if (drag === null && Math.hypot(last.x - press.place.x, last.y - press.place.y) >= DRAG_SLOP) {
      picked = null;
      guided = null;
      drag = begin(press);
      // A guide is let go of at the edge to be gone, and the canvas stays where it is under it.
      edge = drag === null || press.ruler !== null || press.guide !== null ? null : createEdgePan(press.place);
    }

    if (drag !== null) {
      follow();
      edge?.follow(last);
    }
  };

  /**
   * @description
   * End the drag, or leave the press for the click that follows it
   *
   * @param event - The pointer going up
   */
  const onPointerUp = (event: PointerEvent): void => {
    fingers.delete(event.pointerId);

    if (press?.pointer !== event.pointerId) {
      return;
    }

    // A finger and a pen take the color where they are lifted: a browser tells of no click once they slid.
    const taken = isHandHeld(event) && press.stageTool === EStageTool.COLOR ? locate(event) : null;

    clicked = drag === null && taken === null ? press : null;
    release(true);

    if (taken !== null) {
      SAMPLE_PART.get()?.takeColorAt(taken);
    }

    useToolStore.getState().setMeasuring(event.altKey && event.pointerType !== "touch" && !isTyping());
  };

  /**
   * @description
   * Give up on what a pointer that was taken away was doing
   *
   * @param event - The pointer being canceled
   */
  const onPointerCancel = (event: PointerEvent): void => {
    fingers.delete(event.pointerId);

    if (press?.pointer === event.pointerId) {
      release(false);
    }
  };

  /**
   * @description
   * Go on from a click on a guide, which its press selected. A second click in the same place reaches the TextDraw below, as it does with TextDraws,
   * and a double click has the number of the guide typed.
   *
   * @param id - The id of the guide
   * @param place - Where it was clicked, in CSS pixels from the corner of the stage
   * @param event - The click
   */
  const onGuideClick = (id: string, place: IPoint, event: MouseEvent): void => {
    const isAgain = guided?.id === id && event.timeStamp - guided.time <= SECOND_CLICK_TIME && isSamePlace(guided.place, place);
    const [below] = isAgain ? toThings(findStack(place), false) : [];

    guided = { id, place, time: event.timeStamp };

    if (isAgain && event.detail === 2) {
      guided = null;
      runCommand(ECommand.EDIT_CONTENT);
    }
    else if (below !== undefined) {
      guided = null;
      selectUnits([readUnitText(below)]);
      refresh();
    }
  };

  /**
   * @description
   * Put a TextDraw where a tool that draws is clicked, zoom where the one that zooms is, take the color where the color picker is, select what a click picks, or change what the TextDraw shows that a double click is on. The browser counts the clicks, by the pace
   * the user has set the system to. The first click of a double click may have reached a TextDraw below
   * the one that was selected, which is the one that was meant. A double click on a group goes into it, and another one right after that further in,
   * but for the words of what is ready-made, which are typed into at once. Words that were changed by hand there are those of the TextDraw, which is selected for it.
   *
   * @param event - The click
   */
  const onClick = (event: MouseEvent): void => {
    const from = clicked !== null && clicked.handle !== null && clicked.isHand ? aimBelow(clicked) : clicked;

    clicked = null;

    if (from === null || from.handle !== null || from.ruler !== null) {
      return;
    }

    if (from.stageTool === EStageTool.ZOOM) {
      zoomAt(from.place, keys.alt);

      return;
    }

    if (from.stageTool !== null) {
      SAMPLE_PART.get()?.takeColorAt(last);

      return;
    }

    if (from.guide !== null) {
      onGuideClick(from.guide.id, from.place, event);

      return;
    }

    guided = null;

    if (from.draws !== null) {
      putDrawn(from.point, from.draws, keys.mod);
      finishDrawing(from.draws);

      return;
    }

    const { history } = useDocumentStore.getState();
    const { reach } = useToolStore.getState();
    const { place, stack, things } = from;
    const [top] = things;
    const click = { place, stack, history, time: event.timeStamp };
    const isAgain = isSecondClick(picked, { ...click, previous: from.selected });
    // Firefox counts each tap of a finger and of a pen as a first one.
    const isTappedAgain = from.isHand && picked !== null && event.timeStamp - picked.time <= NEXT_CLICK_TIME;
    const isDouble = ((event.detail > 0 && event.detail % 2 === 0) || isTappedAgain) && isAgain && !from.adds;
    const text = isDouble ? picked?.from ?? picked?.id ?? null : null;
    const meant = text === null ? null : readUnitText(text);

    if (meant !== null) {
      const { state } = history.present;
      const label = meant.kind === EMemberKind.GROUP ? findLabelAt(state, meant.id, stack) : null;

      selectUnits([meant]);

      const given = label === null && meant.kind === EMemberKind.GROUP ? findCopyTextAt(stack) : null;
      const words = label ?? given?.textdraw;
      const byHand = words?.own?.includes(EOwnField.TEXT) === true ? words : null;
      const aim = given === null ? null : toCopyAim(state, given, useDocumentStore.getState().locked);
      const canType = aim !== null && canTypeOn(aim.textdraw);
      const isText = meant.kind === EMemberKind.TEXTDRAW || byHand !== null || canType || (label !== null && getPieceTextLabel() !== null);
      const inside = byHand !== null ? toTextDrawUnit(byHand.id) : isText ? meant : findInside(state, meant.id, stack) ?? meant;
      const next = toUnitText(inside);

      selectUnits([inside]);
      reach(next === toThings(stack, false)[0] ? null : next);
      picked = null;

      if (aim !== null && canType) {
        typeOn(aim);
      }
      else if (isText) {
        runCommand(ECommand.EDIT_CONTENT);
      }

      refresh();

      return;
    }

    const before = getSelectedUnits().map(toUnitText);
    const selection = pickOnClick(from.pick, things, from.adds, isAgain);
    const [id] = selection;

    if (!isSameSelection(selection, before)) {
      selectUnits(selection.map(readUnitText));
    }

    picked = selection.length === 1 && id !== undefined && from.pick.found !== null
      ? { ...click, id, from: from.pick.wasSelected && from.pick.found !== id ? from.pick.found : null }
      : null;
    reach(picked === null || picked.id === top ? null : picked.id);
    refresh();
  };

  /**
   * @description
   * Take note of a press that is not a click on the stage: in a panel, in a menu, or with another button.
   * The next click on the stage is a first one again, whatever the press was for. Wherever it is, nothing is measured from then on until the pointer moves with Alt held.
   *
   * @param event - The pointer going down, anywhere in the window
   */
  const onPressElsewhere = (event: PointerEvent): void => {
    useToolStore.getState().setMeasuring(false);

    if (!isMainPress(event) || !(event.target instanceof Node) || !container.contains(event.target)) {
      picked = null;
      guided = null;
    }
  };

  /**
   * @description
   * Take hold again of a pointer the stage lost with its button still down, as it does once another button was pressed and let go of.
   * One whose button is up by then was let go of where the stage could not hear, and what it did is kept as after any release.
   *
   * @param event - The stage losing hold of the pointer, which it does after each release too
   */
  const onLostCapture = (event: PointerEvent): void => {
    if (press?.pointer !== event.pointerId) {
      return;
    }

    if (!isMainHeld(event)) {
      release(true);
    }
    else {
      container.setPointerCapture(event.pointerId);
    }
  };

  /**
   * @description
   * Keep a menu from opening while something is pressed: it would take the pointer, and the drag would never end.
   * A finger or a pen that is held in one place asks for the menu itself, and gives up its press for it.
   *
   * @param event - What asked for the menu, before anything else hears of it
   */
  const onContextMenu = (event: MouseEvent): void => {
    if (press === null) {
      return;
    }

    // A finger that rests with the color picker looks at what the magnifier shows.
    if (drag === null && press.stageTool !== EStageTool.COLOR && event instanceof PointerEvent && isHandHeld(event)) {
      release(false);

      return;
    }

    event.preventDefault();
    event.stopImmediatePropagation();
  };

  /**
   * @description
   * Take note of the keys that change what a drag does, as one is pressed or let go of. With Alt distances come and go at once,
   * but for where something is typed: on a Mac that key types an accent.
   *
   * @param event - The key going down or up
   */
  const onModifier = (event: KeyboardEvent): void => {
    if (DRAG_KEYS.includes(event.key)) {
      const { isMeasuring, setMeasuring, tool } = useToolStore.getState();

      setKeys(readKeysAfter(event));
      setMeasuring(keys.alt && press === null && (isMeasuring || (getKeyName(event) === "Alt" && !takesKeys(document.activeElement))));

      // The cursor says that a click zooms out then, though the pointer is at rest.
      if (keys.alt && tool === EStageTool.ZOOM && useCursorStore.getState().position !== null) {
        noteAltUsed();
      }

      follow();
    }
  };

  /**
   * @description
   * Give a drag up on Escape, and keep every other key from doing anything to the document while one goes on.
   * The arrow keys and Enter are for the color picker while that is taken up.
   * The keys that change what the drag does count at once.
   *
   * @param event - The key going down
   */
  const onKeyDown = (event: KeyboardEvent): void => {
    if (press !== null) {
      event.preventDefault();
      event.stopImmediatePropagation();

      if (event.key === "Escape") {
        const { previous, previousGuide } = press;

        release(false);
        useDocumentStore.getState().select(previous.selection, previous.selectedGroups);

        if (previous.selection.length === 0) {
          useGuideStore.getState().select(previousGuide);
        }
      }
    }

    // They would move what is selected and edit it otherwise. While what reads the screen is on its way they are held for it, by what takes the tool up.
    if (press === null && !event.isComposing && isSampleKey(event) && SAMPLE_PART.get() !== null) {
      event.preventDefault();
      event.stopImmediatePropagation();
      SAMPLE_PART.get()?.pressSampleKey(event);

      return;
    }

    // A key does something, or is typed. Shift and its like only say how the next click is meant.
    if (!DRAG_KEYS.includes(event.key)) {
      picked = null;
      guided = null;
    }

    onModifier(event);
  };

  /**
   * @description
   * Take every key for let go of when the window loses the keyboard, since their release would go unheard.
   * The click that comes back to the window is a first one.
   */
  const onBlur = (): void => {
    setKeys(NO_KEYS);
    useToolStore.getState().setMeasuring(false);
    picked = null;
    guided = null;
    follow();
  };

  /**
   * @description
   * Follow what is done to the document and to what is selected in it. A TextDraw that was reached under another is one that is
   * meant only until something else is selected: picked again later in the list of layers, it is one like any other.
   * A drag changes the document itself, and says so to nobody it is told of here.
   *
   * @param state - The document, with what is selected
   */
  const onDocument = (state: IDocumentState): void => {
    if (drag !== null) {
      return;
    }

    const { reached, reach } = useToolStore.getState();

    if (reached !== null && !isSameSelection(getSelectedUnits(state).map(toUnitText), [reached])) {
      reach(null);
    }

    refresh();
  };

  const unsubscribes = [
    useViewStore.subscribe((state, previous) => {
      if (state.camera !== previous.camera || state.stage !== previous.stage) {
        picked = null;
        guided = null;
        follow();
      }
    }),
    useDocumentStore.subscribe(onDocument),
    useHoverStore.subscribe(() => drag === null && refresh()),
    useGuideStore.subscribe((state, previous) => drag === null && state.hovered !== previous.hovered && refresh()),
    useCursorStore.subscribe(() => drag === null && refresh()),
    useToolStore.subscribe((state, previous) => state.tool !== previous.tool && refresh()),
    useTypingStore.subscribe(({ typed }, before) => (typed === null) !== (before.typed === null) && refresh()),
  ];

  container.addEventListener("pointerdown", onPointerDown);
  container.addEventListener("pointermove", onPointerMove);
  container.addEventListener("pointerup", onPointerUp);
  container.addEventListener("pointercancel", onPointerCancel);
  container.addEventListener("lostpointercapture", onLostCapture);
  container.addEventListener("click", onClick);
  // Heard on the way down, before the shortcuts and the menu, which a drag keeps the keys and the other buttons from.
  window.addEventListener("pointerdown", onPressElsewhere, true);
  window.addEventListener("keydown", onKeyDown, true);
  window.addEventListener("keyup", onModifier, true);
  window.addEventListener("contextmenu", onContextMenu, true);
  window.addEventListener("blur", onBlur);

  return () => {
    release(false);
    unsubscribes.forEach(unsubscribe => unsubscribe());
    container.removeEventListener("pointerdown", onPointerDown);
    container.removeEventListener("pointermove", onPointerMove);
    container.removeEventListener("pointerup", onPointerUp);
    container.removeEventListener("pointercancel", onPointerCancel);
    container.removeEventListener("lostpointercapture", onLostCapture);
    container.removeEventListener("click", onClick);
    window.removeEventListener("pointerdown", onPressElsewhere, true);
    window.removeEventListener("keydown", onKeyDown, true);
    window.removeEventListener("keyup", onModifier, true);
    window.removeEventListener("contextmenu", onContextMenu, true);
    window.removeEventListener("blur", onBlur);
    useToolStore.getState().point("", null);
  };
}
