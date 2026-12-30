import type { JSX } from "react";

import type { IPanelPartProps } from "../../../core/types/props/panel-part.props.type.ts";

import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * A part of a panel: a header with what it shows and its own buttons, and under it what it holds, which scrolls by itself.
 * The header is as tall as the bar over the stage, so that the lines under the two meet, and what is in it stands where what is under it does.
 * What it holds is as wide with a scroll bar as without one, which lies in the empty room at the edge, so that nothing in it moves or finds no place as one comes.
 * It takes all the height it is given. Collapsed, it is its header alone, where the keyboard starts then.
 *
 * @param props - The panel part props
 * @returns The rendered part
 */
function PanelPart(props: IPanelPartProps): JSX.Element {
  const { title, area, header, actions, line, edge, contentRef, children } = props;

  return (
    <aside aria-label={title} data-area={area} className="flex min-h-0 min-w-0 flex-1 flex-col">
      {line}

      <div data-area-start={children === null ? "" : undefined} className={cn("flex h-8 shrink-0 items-center justify-between gap-1.5 pr-1.5 pl-3", children !== null && "border-b")}>
        <h2 className="sr-only">{title}</h2>
        {header}

        {actions !== undefined && <div className="flex shrink-0 items-center gap-1.5">{actions}</div>}
      </div>

      {/*
        * What lies under the scroll bar is empty, so a browser that scrolls sideways to what takes the focus is put back before that shows.
        * It is no stop of the Tab key by itself, which Firefox makes of whatever scrolls: what it holds is.
        */}
      {children !== null && (
        <div
          ref={contentRef}
          data-area-start=""
          tabIndex={-1}
          className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto outline-none *:w-[100cqw]"
          onScroll={(event) => {
            event.currentTarget.scrollLeft = 0;
          }}
        >
          {children}
        </div>
      )}

      {edge}
    </aside>
  );
}

export default PanelPart;
