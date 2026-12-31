import type { JSX } from "react";

import type { ISideHalfProps } from "../../../core/types/props/side-half.props.type.ts";

import { useEffect, useRef } from "react";
import { HALVES } from "../../../core/consts/panel.const.ts";
import { EHalf } from "../../../core/enums/half.enum.ts";
import { EPanel } from "../../../core/enums/panel.enum.ts";
import { readCollapsedHalf, subscribeToHalves } from "../../../core/panel/half.helper.ts";
import { holdsFocus } from "../../../core/utils/focus.ts";
import { useCollapsedHalf } from "../../../hooks/collapsed-half.hook.ts";
import { useKeptTop } from "../../../hooks/kept-top.hook.ts";
import HalfResizer from "../half-resizer/HalfResizer.tsx";
import HalfToggle from "../half-toggle/HalfToggle.tsx";
import PanelPart from "../panel-part/PanelPart.tsx";
import PanelResizer from "../panel-resizer/PanelResizer.tsx";



/**
 * @description
 * A half of the side panel. Its header is always there, with the button that collapses the half to it and opens it again, and what it holds is only rendered while it is open.
 * It is opened scrolled to where it was. The upper one has the edge that resizes the panel, and the lower one the line between the two.
 * When it collapses with the focus in it, or in what is open for a field in it, by whatever does that, the focus goes to that button.
 *
 * @param props - The side half props
 * @returns The rendered half
 */
function SideHalf(props: ISideHalfProps): JSX.Element {
  const { half, header, actions, children } = props;
  const { title, command } = HALVES[half];
  const collapsed = useCollapsedHalf() === half;
  const ref = useRef<HTMLDivElement>(null);
  const contentRef = useKeptTop(half, ref);

  // The stores tell of it before what it holds is taken away, while what has the focus is still in it.
  // Left alone, the focus would go with it, and the keyboard would start over from the top of the window.
  useEffect(() => subscribeToHalves(() => {
    if (readCollapsedHalf() === half && holdsFocus(ref.current)) {
      ref.current?.closest("[data-area]")?.querySelector<HTMLElement>(`[data-command="${command}"]`)?.focus();
    }
  }), [half, command]);

  return (
    <PanelPart
      title={title}
      area={half}
      header={header}
      actions={(
        <>
          {actions}
          <HalfToggle half={half} />
        </>
      )}
      line={half === EHalf.LAYERS ? <HalfResizer /> : undefined}
      edge={half === EHalf.PROPERTIES ? <PanelResizer panel={EPanel.SIDE} /> : undefined}
      contentRef={contentRef}
    >
      {collapsed ? null : children}
    </PanelPart>
  );
}

export default SideHalf;
