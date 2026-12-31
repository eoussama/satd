import type { TNullable } from "@eoussama/core";
import type { IDocument } from "@satd/model";
import type { IRect } from "@satd/viewport";

import type { TReach } from "../group/reach.helper.ts";
import type { IScreenLayout } from "../types/layout.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";
import type { IDistances } from "../types/tool.type.ts";

import { EMemberKind, listGroupTextDraws } from "@satd/model";
import { getBounds } from "@satd/snap";
import { screenToWorld } from "@satd/viewport";
import { useCursorStore } from "../../state/cursor.state.ts";
import { useDocumentStore } from "../../state/document.state.ts";
import { useGameStore } from "../../state/game.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { HOVER_SLACK } from "../consts/stage.const.ts";
import { readReach } from "../group/reach.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { getTextDrawBounds } from "../textdraw/bounds.helper.ts";
import { noteAltUsed } from "../utils/alt-key.ts";
import { onceChanged } from "../utils/at-once.ts";
import { isUnderRuler } from "../view/camera.helper.ts";
import { getScreenRect } from "../view/units.helper.ts";
import { findTextDrawAt } from "./hit.helper.ts";



/**
 * @description
 * What is measured from, with what it was worked out of: it stays as it is for as long as that does, however far the pointer goes
 */
interface IMeasured {

  /**
   * @description
   * The state of the document it was read of
   */
  readonly state: IDocumentState;

  /**
   * @description
   * The layout of the document then
   */
  readonly layout: IScreenLayout;

  /**
   * @description
   * Whether Control or Command was held
   */
  readonly isDeep: boolean;

  /**
   * @description
   * The rectangle around all that is selected and shows, or null when none of that does
   */
  readonly from: TNullable<IRect>;

  /**
   * @description
   * Tells what a click on a TextDraw would take
   */
  readonly reach: TReach;

  /**
   * @description
   * The rectangles of what was pointed at since, by the TextDraw the pointer was on, each null for what is selected itself
   */
  readonly rects: Map<string, TNullable<IRect>>;
}

/**
 * @description
 * Find the rectangle around some TextDraws, by all the game draws of each
 *
 * @param document - The document
 * @param ids - The ids of the TextDraws, of which those that are hidden do not count
 * @param hidden - The ids of those that are hidden
 * @param layout - The layout of the document
 * @returns The rectangle, in world units, or null when none of them shows
 */
function findBounds(document: IDocument, ids: ReadonlySet<string>, hidden: ReadonlySet<string>, layout: IScreenLayout): TNullable<IRect> {
  return getBounds(document.textdraws.filter(({ id }) => ids.has(id) && !hidden.has(id)).map(textdraw => getTextDrawBounds(textdraw, layout)));
}

/**
 * @description
 * Read what is measured from as things are now
 *
 * @returns What was found, with nothing pointed at yet
 */
function readMeasured(): IMeasured {
  const state = useDocumentStore.getState();
  const { isDeep } = useToolStore.getState();
  const layout = readScreenLayout();

  return {
    state,
    layout,
    isDeep,
    from: findBounds(state.history.present.state, new Set(state.selection), state.hidden, layout),
    reach: readReach(isDeep),
    rects: new Map(),
  };
}

/**
 * @description
 * Find the rectangle of what is pointed at, by the rule of a click: a group as one, or what is right in it once it was gone into
 *
 * @param measured - What is measured from
 * @param id - The id of the TextDraw the pointer is on
 * @returns The rectangle, in world units, or null when it is what is selected itself
 */
function findPointed(measured: IMeasured, id: string): TNullable<IRect> {
  const { layout, reach, state } = measured;
  const document = state.history.present.state;
  const thing = reach(id);
  const selected = new Set(state.selection);
  const held = new Set(thing.kind === EMemberKind.GROUP ? listGroupTextDraws(document, [thing.id]) : [thing.id]);

  return [...held].every(other => selected.has(other)) ? null : findBounds(document, held, state.hidden, layout);
}

/**
 * @description
 * Keep the tool store told of how far what is selected is from what the pointer is over, for as long as Alt is held over the canvas and Select is the tool.
 *
 * - It is measured from the rectangle around all of what is selected that shows, to that of what a click would take where the pointer is.
 *   What is locked counts, which a click passes through: a panel behind a screen is often locked, and is what one measures to. A guide does not.
 * - Where that is nothing, or what is selected itself, it is measured to the edges of the game's screen.
 * - The rectangles are those that catch, align and spread: everything the game draws of a TextDraw. So the numbers are the ones a drag shows.
 *
 * It is found again as the pointer moves and as the document, what is selected in it or the view changes. The store only hears of it once
 * something else is measured, so nothing is drawn while the pointer moves within one thing. As distances come up, Alt counts as used.
 *
 * @returns Stops the listening
 */
export function trackDistances(): () => void {
  let measured: TNullable<IMeasured> = null;

  /**
   * @description
   * Work out what is measured now
   *
   * @returns What shows it, or null when nothing is measured
   */
  const read = (): TNullable<IDistances> => {
    const { drag, isDeep, isMeasuring, tool } = useToolStore.getState();
    const { camera, hand, options, screen } = useViewStore.getState();
    const { position } = useCursorStore.getState();
    const state = useDocumentStore.getState();

    if (!isMeasuring || tool !== null || hand || drag !== null || position === null || state.selection.length === 0 || isUnderRuler(position, options)) {
      return null;
    }

    const layout = readScreenLayout();

    if (measured === null || measured.state !== state || measured.layout !== layout || measured.isDeep !== isDeep) {
      measured = readMeasured();
    }

    const { from, rects } = measured;

    if (from === null) {
      return null;
    }

    const id = findTextDrawAt(layout, state.history.present.state.textdraws, screenToWorld(camera, position), HOVER_SLACK / camera.zoom, other => state.hidden.has(other));

    if (id !== null && !rects.has(id)) {
      rects.set(id, findPointed(measured, id));
    }

    const to = id === null ? null : rects.get(id) ?? null;

    return { from, to: to ?? getScreenRect(screen), isToScreen: to === null };
  };

  const update = onceChanged((): void => {
    const { distances, isMeasuring, measure } = useToolStore.getState();

    if (!isMeasuring && distances === null) {
      measured = null;

      return;
    }

    const next = read();

    if (next !== null) {
      noteAltUsed();
    }

    measure(next);
  });

  const unsubscribes = [
    useCursorStore.subscribe(update),
    useViewStore.subscribe(update),
    useDocumentStore.subscribe(update),
    useGameStore.subscribe(update),
    useToolStore.subscribe(update),
  ];

  // Alt may be held already, over a pointer at rest.
  update();

  return () => unsubscribes.forEach(unsubscribe => unsubscribe());
}
