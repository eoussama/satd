import type { JSX } from "react";

import { useLayoutEffect, useRef } from "react";
import { LENS_PIXELS } from "../../../core/consts/sample.const.ts";
import { followSample } from "../../../core/sample/lens.helper.ts";



/**
 * @description
 * The magnifier beside the pointer while the color picker is taken up: the pixels of the game's screen around the one that is pointed at, each as a square,
 * and under them the color a click would take, by its name too where it follows one of a palette, and what it is of.
 * It is rendered once as the tool is taken up, and goes along with the pointer and shows what is there by itself from then on.
 * A screen reader is told the same in words, once the pointer rests.
 *
 * @returns The rendered magnifier
 */
function ColorLens(): JSX.Element {
  const lensRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const swatchRef = useRef<HTMLSpanElement>(null);
  const nameRef = useRef<HTMLSpanElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);
  const titleRef = useRef<HTMLParagraphElement>(null);
  const markRef = useRef<HTMLSpanElement>(null);

  useLayoutEffect(() => {
    const [lens, canvas, swatch, name, value, title, mark] = [lensRef.current, canvasRef.current, swatchRef.current, nameRef.current, valueRef.current, titleRef.current, markRef.current];

    return lens === null || canvas === null || swatch === null || name === null || value === null || title === null || mark === null ? undefined : followSample({ lens, canvas, swatch, name, value, title, mark });
  }, []);

  return (
    <>
      <span ref={markRef} aria-hidden="true" data-slot="color-mark" className="pointer-events-none invisible fixed top-0 left-0 z-40 border border-white outline outline-black" />

      <div ref={lensRef} aria-hidden="true" data-slot="color-lens" className="pointer-events-none invisible fixed top-0 left-0 z-60 w-33.5 overflow-hidden rounded-md border border-edge bg-popover text-xs text-popover-foreground shadow-md forced-color-adjust-none">
        <div className="relative bg-checker">
          <canvas ref={canvasRef} {...LENS_PIXELS} className="block h-27 w-33 [image-rendering:pixelated]" />
          <span className="absolute top-12 left-15 size-3 border border-white outline outline-black" />
        </div>

        <div className="border-t px-2 py-1.5">
          <div className="flex gap-1.5 leading-4 font-medium tabular-nums">
            <span className="mt-px size-3.5 shrink-0 overflow-hidden rounded-sm border border-input bg-checker data-named:rounded-full">
              <span ref={swatchRef} className="block size-full" />
            </span>
            <span className="flex min-w-0 flex-1 flex-wrap gap-x-1.5">
              <span ref={nameRef} className="max-w-full truncate empty:hidden" />
              <span ref={valueRef} />
            </span>
          </div>

          <p ref={titleRef} className="line-clamp-2 leading-4 wrap-anywhere text-muted-foreground" />
        </div>
      </div>
    </>
  );
}

export default ColorLens;
