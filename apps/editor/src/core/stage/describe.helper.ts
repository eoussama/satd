import type { TNullable } from "@eoussama/core";
import type { IGuide } from "@satd/snap";

import type { IScreenLayout } from "../types/layout.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";

import { KINDS } from "../consts/kind.const.ts";
import { getSelectedTextDraws } from "../document/selection.helper.ts";
import { getGroupTitle } from "../group/name.helper.ts";
import { getSelectedGroup, getSelectedUnits } from "../group/unit.helper.ts";
import { describeGuide } from "../guide/guide.helper.ts";
import { getLayerPreview } from "../layers/preview.helper.ts";
import { sayGroup } from "../prefab/say.helper.ts";
import { formatNumber } from "../properties/number.helper.ts";
import { getTextDrawKind } from "../textdraw/kind.helper.ts";
import { formatScreen } from "../view/screen.helper.ts";
import { describeSize } from "../view/size.helper.ts";



/**
 * @description
 * Say what the canvas shows, for whoever cannot see it: how large the game's screen is, how many TextDraws are on it,
 * and what is selected, with where it is and how large. The list of layers has the rest of them, by name.
 * A guide is no part of what the game shows, and is only spoken of while it is selected.
 *
 * @param state - The document and what is selected in it
 * @param guide - The guide that is selected, or null when none is
 * @param layout - The layout of the document on the target screen
 * @returns The words, a sentence for each
 */
export function describeCanvas(state: Pick<IDocumentState, "history" | "selectedGroups" | "selection">, guide: TNullable<IGuide>, layout: IScreenLayout): string {
  const { textdraws } = state.history.present.state;
  const selected = getSelectedTextDraws(state);
  const [first] = selected;
  const screen = `The game's screen, ${formatScreen(layout.screen)},`;
  const size = describeSize(selected, layout, state)?.units ?? "";

  const picked = guide === null ? "" : ` ${describeGuide(guide)} is selected.`;

  if (textdraws.length === 0) {
    return `${screen} with nothing on it.${picked}`;
  }

  const count = `${screen} with ${textdraws.length === 1 ? "1 TextDraw" : `${textdraws.length} TextDraws`}.`;

  if (first === undefined) {
    return `${count}${picked === "" ? " Nothing is selected." : picked}`;
  }

  const group = getSelectedGroup(state);
  const units = getSelectedUnits(state);

  if (group !== null) {
    return `${count} ${getGroupTitle(group)} is selected: ${sayGroup(group, selected.length)}, ${size} in all.`;
  }

  if (selected.length > 1) {
    return `${count} ${units.length} are selected, ${size} in all.`;
  }

  const shown = [KINDS[getTextDrawKind(first)].title.toLowerCase(), getLayerPreview(first), `at ${formatNumber(first.position.x)}, ${formatNumber(first.position.y)}`, size];

  return `${count} ${first.name} is selected: ${shown.filter(part => part !== "").join(", ")}.`;
}
