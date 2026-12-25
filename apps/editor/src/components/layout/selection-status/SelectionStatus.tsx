import type { JSX } from "react";

import { getBounds } from "@satd/snap";
import { formatNumber } from "../../../core/properties/number.helper.ts";
import { getFrameRect, getResizeFrame } from "../../../core/resize/frame.helper.ts";
import { getTextDrawBounds } from "../../../core/textdraw/bounds.helper.ts";
import { getTextDrawKind } from "../../../core/textdraw/kind.helper.ts";
import { worldToCanvasRect } from "../../../core/view/units.helper.ts";
import { useScreenLayout } from "../../../hooks/screen-layout.hook.ts";
import { useSelectedTextDraws } from "../../../hooks/selected-textdraws.hook.ts";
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
 * What is selected, in the status bar: the kind and the name of the one TextDraw that is, and how large it is on the game's screen,
 * in canvas units and in pixels of the target screen. Of several it is the size of the rectangle around them all.
 * The size is that of the frame the canvas draws around them. In a narrow window the pixels go first, and then the whole of it.
 *
 * @returns The rendered selection, or null while nothing is selected
 */
function SelectionStatus(): JSX.Element | null {
  const textdraws = useSelectedTextDraws();
  const layout = useScreenLayout();
  const [first] = textdraws;
  const frame = textdraws.length === 1 && first !== undefined ? getResizeFrame(first, layout) : null;
  const bounds = frame === null ? getBounds(textdraws.map(textdraw => getTextDrawBounds(textdraw, layout))) : getFrameRect(frame);

  if (bounds === null || first === undefined) {
    return null;
  }

  const units = worldToCanvasRect(bounds, layout.screen);

  return (
    <div className="ml-2 flex min-w-0 items-center gap-3 max-md:hidden">
      {textdraws.length === 1 && (
        <p title="Selection" className="flex min-w-0 items-center gap-1.5 text-foreground">
          <KindIcon kind={getTextDrawKind(first)} className="size-3.5 shrink-0 text-muted-foreground" />
          <span className="max-w-32 truncate">{first.name}</span>
        </p>
      )}

      <p title="Size of the selection, in canvas units" className="shrink-0">{formatSize(units.width, units.height, 2)}</p>

      <p title="Size of the selection, in pixels of the target screen" className="shrink-0 max-lg:hidden">
        {`${formatSize(bounds.width, bounds.height, 1)} px`}
      </p>
    </div>
  );
}

export default SelectionStatus;
