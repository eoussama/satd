import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { ISnapTargets } from "@satd/snap";

import type { ISnapping } from "../types/move.type.ts";

import { toVisibleRect } from "@satd/viewport";
import { useDocumentStore } from "../../state/document.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { createTargets, getSnapOptions } from "../move/snapping.helper.ts";



/**
 * @description
 * List the selected TextDraws the tools of the canvas act on: those that are not locked.
 * A hidden one that is selected goes along with the others, so that it is where it should be once it is shown again.
 *
 * @returns The TextDraws, in the order of the document
 */
export function readMovable(): Array<ITextDraw> {
  const { history, selection, locked } = useDocumentStore.getState();
  const selected = new Set(selection);

  return history.present.state.textdraws.filter(textdraw => selected.has(textdraw.id) && !locked.has(textdraw.id));
}

/**
 * @description
 * Find the TextDraw the handles are on: the one that is selected, alone, when it is shown and not locked
 *
 * @returns The TextDraw, or null when there are no handles
 */
export function readResizable(): TNullable<ITextDraw> {
  const { history, selection, hidden, locked } = useDocumentStore.getState();
  const [id] = selection;

  if (id === undefined || selection.length > 1 || hidden.has(id) || locked.has(id)) {
    return null;
  }

  return history.present.state.textdraws.find(textdraw => textdraw.id === id) ?? null;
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
 * Read what a drag can catch on, for as long as the drag goes on. The settings, the view and the document are read each time,
 * so a change of any of them is in force at the next move of the pointer. What there is to catch on is laid out again
 * only when one of them changed, since every other TextDraw of the document goes into it.
 *
 * @param excluded - The ids of the TextDraws that are dragged, which do not catch on themselves
 * @returns Reads what there is to catch on and how, or null while snapping is off
 */
export function createSnapping(excluded: ReadonlySet<string>): () => TNullable<ISnapping> {
  let laid: TNullable<readonly [keys: ReadonlyArray<unknown>, targets: ISnapTargets]> = null;

  return () => {
    const { camera, stage, screen, options } = useViewStore.getState();
    const { canvas } = useSettingsStore.getState().settings;
    const { history, hidden } = useDocumentStore.getState();
    const keys = [camera, stage, screen, canvas.snapTargets, hidden];

    if (!options.snapping) {
      return null;
    }

    if (laid === null || keys.some((key, index) => key !== laid?.[0][index])) {
      const others = history.present.state.textdraws.filter(textdraw => !excluded.has(textdraw.id) && !hidden.has(textdraw.id));

      laid = [keys, createTargets(readScreenLayout(), others, toVisibleRect(camera, stage), canvas.snapTargets)];
    }

    return { targets: laid[1], options: getSnapOptions(camera, screen, options, canvas) };
  };
}
