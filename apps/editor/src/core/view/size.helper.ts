import type { TNullable } from "@eoussama/core";
import type { IDocument, ITextDraw } from "@satd/model";

import type { IScreenLayout } from "../types/layout.type.ts";
import type { IDocumentState } from "../types/state/document-state.type.ts";

import { inOrder } from "@satd/language";
import { standsForPiece } from "../piece/read.helper.ts";
import { formatSize } from "../properties/number.helper.ts";
import { getFrameRect, getResizeFrame } from "../resize/frame.helper.ts";
import { getJointBounds } from "../textdraw/joint.helper.ts";
import { worldToCanvasRect } from "./units.helper.ts";



/**
 * @description
 * How large something is, as it is written
 */
interface ISizeWords {

  /**
   * @description
   * The size in canvas units
   */
  readonly units: string;

  /**
   * @description
   * The size in pixels of the target screen
   */
  readonly pixels: string;
}

/**
 * @description
 * The size that was told last, with what it was told of. The status bar and the words for a screen reader ask for the same one,
 * and that of thousands of TextDraws takes a while to work out.
 */
let told: TNullable<{ readonly textdraws: ReadonlyArray<ITextDraw>; readonly layout: IScreenLayout; readonly document: TNullable<IDocument>; readonly size: TNullable<ISizeWords> }> = null;

/**
 * @description
 * Work out how large TextDraws are together on the game's screen
 *
 * @param textdraws - The TextDraws
 * @param layout - The layout of the document on the target screen
 * @param document - The document, or null where they are told of by themselves
 * @param selectedGroups - The ids of the groups that are selected as one
 * @returns The size, or null when there are none
 */
function measureSize(textdraws: ReadonlyArray<ITextDraw>, layout: IScreenLayout, document: TNullable<IDocument>, selectedGroups: ReadonlyArray<string>): TNullable<ISizeWords> {
  const [first] = textdraws;
  const isOne = textdraws.length === 1 && first !== undefined && (document === null || !standsForPiece(document, selectedGroups, first));
  const frame = isOne ? getResizeFrame(first, layout) : null;
  const bounds = frame === null ? getJointBounds(textdraws, layout, document?.groups ?? []) : getFrameRect(frame);

  if (bounds === null) {
    return null;
  }

  const units = worldToCanvasRect(bounds, layout.screen);

  return { units: formatSize(units.width, units.height, 2), pixels: inOrder(`${formatSize(bounds.width, bounds.height, 1)} px`) };
}

/**
 * @description
 * Tell how large what is selected is on the game's screen: the one TextDraw by the frame its handles are on,
 * and several by the rectangle around them all
 *
 * @param textdraws - The selected TextDraws
 * @param layout - The layout of the document on the target screen
 * @param state - The state of the document they are selected in, or null for TextDraws that are told of by themselves, as they are unless it is given
 * @returns The size, or null when nothing is selected
 */
export function describeSize(textdraws: ReadonlyArray<ITextDraw>, layout: IScreenLayout, state: TNullable<Pick<IDocumentState, "history" | "selectedGroups">> = null): TNullable<ISizeWords> {
  const document = state?.history.present.state ?? null;

  if (told?.textdraws !== textdraws || told.layout !== layout || told.document !== document) {
    told = { textdraws, layout, document, size: measureSize(textdraws, layout, document, state?.selectedGroups ?? []) };
  }

  return told.size;
}
