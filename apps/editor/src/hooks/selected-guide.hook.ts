import type { TNullable } from "@eoussama/core";
import type { IGuide } from "@satd/snap";

import { findGuide } from "../core/guide/guide.helper.ts";
import { getGuides } from "../core/guide/keep.helper.ts";
import { useGuideStore } from "../state/guide.state.ts";
import { useSettledDocument } from "./settled-document.hook.ts";



/**
 * @description
 * Read the guide that is selected, and keep it up to date. It holds still while something is dragged on the canvas, the guide itself too.
 *
 * @returns The guide, or null when none is selected
 */
export function useSelectedGuide(): TNullable<IGuide> {
  const id = useGuideStore(state => state.selected);

  return useSettledDocument(state => findGuide(getGuides(state.history.present.state), id));
}
