import type { TNullable } from "@eoussama/core";
import type { ITextDraw } from "@satd/model";
import type { JSX } from "react";

import type { IScreenLayout } from "../../../core/types/layout.type.ts";

import { getBounds } from "@satd/snap";
import { useEffect, useRef } from "react";
import { getSelectedTextDraws } from "../../../core/document/selection.helper.ts";
import { readScreenLayout } from "../../../core/layout/screen.helper.ts";
import { formatNumber } from "../../../core/properties/number.helper.ts";
import { getFrameRect, getResizeFrame } from "../../../core/resize/frame.helper.ts";
import { getTextDrawBounds } from "../../../core/textdraw/bounds.helper.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { worldToCanvasRect } from "../../../core/view/units.helper.ts";
import { useScreenLayout } from "../../../hooks/screen-layout.hook.ts";
import { useSelectedTextDraws } from "../../../hooks/selected-textdraws.hook.ts";
import { followDrag } from "../../../state/stores.helper.ts";
import KindIcon from "../../generic/kind-icon/KindIcon.tsx";



/**
 * @description
 * Write the size of something, rounded to what can be told apart
 *
 * @param width - The width
 * @param height - The height
 * @param decimals - How many decimals it is worth
 * @returns The size, such as "120 × 40.5"
 */
function formatSize(width: number, height: number, decimals: number): string {
  return `${formatNumber(Number(width.toFixed(decimals)))} × ${formatNumber(Number(height.toFixed(decimals)))}`;
}

/**
 * @description
 * Tell how large what is selected is on the game's screen: the one TextDraw by the frame its handles are on,
 * and several by the rectangle around them all
 *
 * @param textdraws - The selected TextDraws
 * @param layout - The layout of the document on the target screen
 * @returns The size in canvas units and in pixels of the target screen, as it is written, or null when nothing is selected
 */
function describeSize(textdraws: ReadonlyArray<ITextDraw>, layout: IScreenLayout): TNullable<{ readonly units: string; readonly pixels: string }> {
  const [first] = textdraws;
  const frame = textdraws.length === 1 && first !== undefined ? getResizeFrame(first, layout) : null;
  const bounds = frame === null ? getBounds(textdraws.map(textdraw => getTextDrawBounds(textdraw, layout))) : getFrameRect(frame);

  if (bounds === null) {
    return null;
  }

  const units = worldToCanvasRect(bounds, layout.screen);

  return { units: formatSize(units.width, units.height, 2), pixels: `${formatSize(bounds.width, bounds.height, 1)} px` };
}

/**
 * @description
 * What is selected, in the status bar: the kind and the name of the one TextDraw that is, and how large it is on the game's screen,
 * in canvas units and in pixels of the target screen. Of several it is the size of the rectangle around them all.
 * The size goes along with a drag on the canvas, without rendering.
 * In a narrow window the pixels go first, as those of the pointer do, so that the name stays one that can be read, and then the whole of it.
 *
 * @returns The rendered selection, or null while nothing is selected
 */
function SelectionStatus(): TNullable<JSX.Element> {
  const textdraws = useSelectedTextDraws();
  const layout = useScreenLayout();
  const unitsRef = useRef<HTMLParagraphElement>(null);
  const pixelsRef = useRef<HTMLParagraphElement>(null);
  const size = describeSize(textdraws, layout);
  const [first] = textdraws;

  useEffect(() => followDrag((state) => {
    const next = describeSize(getSelectedTextDraws(state), readScreenLayout());

    if (next !== null && unitsRef.current !== null && pixelsRef.current !== null) {
      unitsRef.current.textContent = next.units;
      pixelsRef.current.textContent = next.pixels;
    }
  }), []);

  if (size === null || first === undefined) {
    return null;
  }

  return (
    <div className="ml-2 flex min-w-0 items-center gap-3 max-md:hidden">
      {textdraws.length === 1 && (
        <p title="Selection" className="flex min-w-0 items-center gap-1.5 text-foreground">
          <KindIcon kind={getTextDrawKind(first)} className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="max-w-32 truncate">{first.name}</span>
        </p>
      )}

      <p ref={unitsRef} title="Size of the selection, in canvas units" className="shrink-0">{size.units}</p>
      <p ref={pixelsRef} title="Size of the selection, in pixels of the target screen" className="shrink-0 max-xl:hidden">{size.pixels}</p>
    </div>
  );
}

export default SelectionStatus;
