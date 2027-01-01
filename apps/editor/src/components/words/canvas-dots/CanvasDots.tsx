import type { TNullable } from "@eoussama/core";
import type { FocusEvent, JSX } from "react";

import { useId, useLayoutEffect, useState } from "react";
import { blurRow, holdRow, leaveRow, letRowGo, passWheel, pickOnCanvas, placeRow, travelOnCanvas } from "../../../core/words/canvas.helper.ts";
import { useWordsStore } from "../../../state/words.state.ts";
import ColorDots from "../color-dots/ColorDots.tsx";



/**
 * @description
 * The row of dots over the words that are selected in a text that is typed on the canvas, with what there is to know of them under it.
 * It stands beside the canvas and not in it, so that a press on it is none on the canvas, and goes along with the words without being rendered.
 * The Tab key goes past it, since it leaves the text. The command that colors the words takes the keys here.
 *
 * @returns The rendered row, or null while no words are selected
 */
function CanvasDots(): TNullable<JSX.Element> {
  const colors = useWordsStore(state => state.colors);
  const [side, setSide] = useState<"bottom" | "top">("top");
  const id = useId();

  // What is said under the dots makes the row another size.
  useLayoutEffect(placeRow, [colors]);

  if (colors === null) {
    return null;
  }

  /**
   * @description
   * Have the tooltips of the dots be on the side of the row the words are not on
   *
   * @param event - The pointer or the focus coming to the row
   * @param event.currentTarget - The row
   */
  const readSide = (event: { readonly currentTarget: HTMLElement }): void => {
    setSide(event.currentTarget.dataset.side === "bottom" ? "bottom" : "top");
  };

  return (
    <div
      ref={holdRow}
      data-slot="canvas-dots"
      data-away=""
      className="absolute top-0 left-0 z-15 flex w-max flex-col rounded-xl border border-edge bg-popover p-0.75 text-popover-foreground data-away:pointer-events-none data-away:opacity-0"
      onPointerEnter={readSide}
      onPointerLeave={letRowGo}
      onFocus={readSide}
      onBlur={(event: FocusEvent<HTMLDivElement>) => blurRow(event.relatedTarget)}
      onMouseDown={event => event.preventDefault()}
      onWheel={event => passWheel(event.nativeEvent)}
    >
      <ColorDots colors={colors} describedBy={colors.note === null ? undefined : id} side={side} isStop={false} onPick={pickOnCanvas} onLeave={leaveRow} onTravel={travelOnCanvas} />
      {colors.note !== null && <p id={id} data-slot="words-note" className="w-60 px-1.5 pt-0.5 pb-1 text-[0.6875rem] leading-4 text-pretty">{colors.note}</p>}
    </div>
  );
}

export default CanvasDots;
