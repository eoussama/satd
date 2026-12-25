import type { CSSProperties, JSX } from "react";

import { CANVAS_HEIGHT, CANVAS_WIDTH } from "@satd/model";



/**
 * @description
 * The stage: what is left of the window between the panels, where the game's screen is laid out.
 * The screen is a frame at the proportions of the canvas, as large as the stage has room for:
 * as wide as the stage, or as wide as its height allows at those proportions, whichever is less.
 *
 * @returns The rendered stage
 */
function Stage(): JSX.Element {
  const proportions = {
    "aspectRatio": `${CANVAS_WIDTH} / ${CANVAS_HEIGHT}`,
    "--screen-ratio": CANVAS_WIDTH / CANVAS_HEIGHT,
  } as CSSProperties;

  return (
    <main className="min-w-0 flex-1 bg-stage p-8">
      <div className="grid size-full place-items-center [container-type:size]">
        <section
          aria-label="Game screen"
          className="grid w-[min(100cqw,calc(100cqh*var(--screen-ratio)))] place-items-center border bg-black"
          style={proportions}
        >
          <p className="text-xs text-muted-foreground tabular-nums">{`${CANVAS_WIDTH} × ${CANVAS_HEIGHT}`}</p>
        </section>
      </div>
    </main>
  );
}

export default Stage;
