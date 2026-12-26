import type { IPoint } from "@satd/viewport";

import { screenToWorld } from "@satd/viewport";
import { useDocumentStore } from "../../state/document.state.ts";
import { useViewStore } from "../../state/view.state.ts";
import { HOVER_SLACK } from "../consts/stage.const.ts";
import { readScreenLayout } from "../layout/screen.helper.ts";
import { findTextDrawsAt } from "../stage/hit.helper.ts";
import { isUnderRuler } from "../view/camera.helper.ts";



/**
 * @description
 * Find every TextDraw a place of the stage is over that the pointer may take, from the one on top down:
 * not those that are hidden, which are not there, nor those that are locked, which it passes through
 *
 * @param place - The place, in CSS pixels from the corner of the stage
 * @returns The ids of the TextDraws
 */
export function findStack(place: IPoint): Array<string> {
  const { camera, options } = useViewStore.getState();
  const { history, hidden, locked } = useDocumentStore.getState();

  return isUnderRuler(place, options)
    ? []
    : findTextDrawsAt(readScreenLayout(), history.present.state.textdraws, screenToWorld(camera, place), HOVER_SLACK / camera.zoom, id => hidden.has(id) || locked.has(id));
}
