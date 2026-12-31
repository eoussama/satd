import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { IGuide, ISnapTargets } from "@satd/snap";
import type { IRect } from "@satd/viewport";

import type { IHandled } from "../types/handled.type.ts";
import type { ISnapping } from "../types/move.type.ts";

import { toVisibleRect } from "@satd/viewport";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useToolStore } from "../../state/tool.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { readUnlocked } from "../document/locked.helper.ts";
import { getSelectionBounds } from "../document/selection.helper.ts";
import { createReach } from "../group/reach.helper.ts";
import { getSelectedUnits, partTextDraws, readUnitText, toSelected, toTextDrawUnit, toUnitText } from "../group/unit.helper.ts";
import { getGuides } from "../guide/keep.helper.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { createTargets, getSnapOptions } from "../move/snapping.helper.ts";
import { getHandled } from "../resize/handled.helper.ts";



/**
 * @description
 * List the selected TextDraws the tools of the canvas act on: those that are not locked.
 * A hidden one that is selected goes along with the others, so that it is where it should be once it is shown again.
 *
 * @returns The TextDraws, in the order of the document
 */
export function readMovable(): Array<ITextDraw> {
  const movable = new Set(readUnlocked());

  return useDocumentStore.getState().history.present.state.textdraws.filter(textdraw => movable.has(textdraw.id));
}

/**
 * @description
 * Tell what the handles on the canvas are on now
 *
 * @returns The TextDraws, with the rectangle and the handles there are, or null when there are none
 */
export function readHandled(): TNullable<IHandled> {
  const state = useDocumentStore.getState();

  return getHandled(state.history.present.state, state, readScreenLayout());
}

/**
 * @description
 * Check if a rectangle lies whole in another
 *
 * @param inner - The rectangle
 * @param outer - The other one
 * @returns True if no part of it is outside the other, false otherwise
 */
function isWithin(inner: IRect, outer: IRect): boolean {
  return inner.x >= outer.x && inner.y >= outer.y && inner.x + inner.width <= outer.x + outer.width && inner.y + inner.height <= outer.y + outer.height;
}

/**
 * @description
 * Find the rectangle around what the game draws of a TextDraw or of all that shows of a group
 *
 * @param text - The TextDraw or the group, as toUnitText writes it
 * @returns The rectangle, in world units, or null when there is none of it
 */
function readThingBounds(text: string): TNullable<IRect> {
  const { hidden, history } = useDocumentStore.getState();
  const document = history.present.state;
  const { selection } = toSelected(document, [readUnitText(text)]);
  const shown = selection.filter(id => !hidden.has(id));

  return getSelectionBounds(shown.length === 0 ? selection : shown, document, readScreenLayout());
}

/**
 * @description
 * Find the selected TextDraw or group a press takes hold of though others lie over it:
 *
 * - The one the last click reached under others: it was reached to be moved.
 * - One that lies whole under another, as when it was picked in the list of layers: there is no other place to take hold of it.
 *
 * Any other is not held on to. A button that lies on a selected panel is what a press on it takes.
 *
 * @param things - What is under the pointer, each TextDraw and each group as toUnitText writes it, from the one on top down
 * @returns The one it takes, or null when that is the one on top
 */
export function readHeld(things: ReadonlyArray<string>): TNullable<string> {
  const [unit, ...others] = getSelectedUnits();
  const held = unit === undefined || others.length > 0 ? null : toUnitText(unit);
  const place = held === null ? -1 : things.indexOf(held);

  if (held === null || place <= 0) {
    return null;
  }

  if (useToolStore.getState().reached === held) {
    return held;
  }

  const [own, ...over] = [held, ...things.slice(0, place)].map(readThingBounds);

  return own != null && over.some(rect => rect !== null && isWithin(own, rect)) ? held : null;
}

/**
 * @description
 * Tell the step the settings have the numbers a drag leaves rounded to
 *
 * @returns The step, in canvas units, or null while they are not rounded
 */
export function readStep(): TNullable<number> {
  const { round, roundStep } = useSettingsStore.getState().settings.canvas;

  return round ? roundStep : null;
}

/**
 * @description
 * No guide to catch on
 */
const NO_GUIDES: ReadonlyArray<IGuide> = [];

/**
 * @description
 * Read what a drag can catch on, for as long as the drag goes on. The settings, the view and the document are read each time,
 * so a change of any of them is in force at the next move of the pointer. What there is to catch on is laid out again
 * only when one of them changed, since every other TextDraw of the document goes into it.
 *
 * @param excluded - The ids of the TextDraws that are dragged, which do not catch on themselves
 * @param isGuided - Whether it catches on the guides, which it does unless given. One guide does not catch on another.
 * @returns Reads what there is to catch on and how, or null while snapping is off
 */
export function createSnapping(excluded: ReadonlySet<string>, isGuided: boolean = true): () => TNullable<ISnapping> {
  let laid: TNullable<readonly [keys: ReadonlyArray<unknown>, targets: ISnapTargets]> = null;

  return () => {
    const { camera, stage, screen, options } = useViewStore.getState();
    const { canvas } = useSettingsStore.getState().settings;
    const { history, hidden } = useDocumentStore.getState();
    const { gesture } = history;
    // Guides nobody sees catch nothing.
    const guides = isGuided && options.guides ? getGuides(history.present.state) : NO_GUIDES;
    const keys = [camera, stage, screen, canvas.snapTargets, hidden, guides];

    if (!options.snapping) {
      return null;
    }

    if (laid === null || keys.some((key, index) => key !== laid?.[0][index])) {
      const { state } = history.present;
      const reach = createReach(state, [...excluded].map(toTextDrawUnit), false);
      // What the drag itself made, as a corner that comes into what is ready-made, goes along with it.
      const known = gesture === null ? null : new Set(gesture.origin.present.state.textdraws.map(({ id }) => id));
      const others = state.textdraws.filter(textdraw => !excluded.has(textdraw.id) && !hidden.has(textdraw.id) && known?.has(textdraw.id) !== false);
      const things = partTextDraws(others, textdraw => reach(textdraw.id));

      laid = [keys, createTargets(readScreenLayout(), guides, things, toVisibleRect(camera, stage), canvas.snapTargets, state.groups)];
    }

    return { targets: laid[1], options: getSnapOptions(camera, screen, options, canvas) };
  };
}
