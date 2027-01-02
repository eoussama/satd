import type { JSX } from "react";

import type { IHelpFrameProps } from "../../../core/types/props/help-frame.props.type.ts";

import { useEffect, useRef } from "react";
import { POINT_TIME } from "../../../core/consts/help-panel.const.ts";
import { findPointed } from "../../../core/help/point.helper.ts";
import { useHelpStore } from "../../../state/help.state.ts";



/**
 * @description
 * How far the frame is from what it is around, in CSS pixels
 */
const GAP = 3;

/**
 * @description
 * The frame around what the help points at, which follows it for a few seconds. A press anywhere takes it away.
 *
 * @param props - The help frame props
 * @returns The rendered frame
 */
function HelpFrame(props: IHelpFrameProps): JSX.Element {
  const { target } = props;
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const element = findPointed(target);
    const end = performance.now() + POINT_TIME;
    const { point } = useHelpStore.getState();
    const controller = new AbortController();
    let frame = 0;

    /**
     * @description
     * Lay the frame around it, and again with the next picture of the page for as long as it shows
     */
    const follow = (): void => {
      if (element === null || !element.isConnected || performance.now() > end) {
        point(null);

        return;
      }

      const { height, width, x, y } = element.getBoundingClientRect();

      Object.assign(ref.current?.style ?? {}, { left: `${x - GAP}px`, top: `${y - GAP}px`, width: `${width + 2 * GAP}px`, height: `${height + 2 * GAP}px` });
      frame = requestAnimationFrame(follow);
    };

    follow();
    window.addEventListener("pointerdown", () => point(null), { capture: true, signal: controller.signal });

    return () => {
      cancelAnimationFrame(frame);
      controller.abort();
    };
  }, [target]);

  return <div ref={ref} aria-hidden="true" data-slot="help-frame" className="pointer-events-none fixed z-50 rounded-lg border-2 border-primary forced-color-adjust-none forced-colors:border-ring" />;
}

export default HelpFrame;
