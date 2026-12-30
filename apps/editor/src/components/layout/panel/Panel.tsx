import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IPanelProps } from "../../../core/types/props/panel.props.type.ts";

import { PanelLeftClose, PanelRightClose } from "lucide-react";
import { useEffect, useRef } from "react";
import { PANELS } from "../../../core/consts/panel.const.ts";
import { ESide } from "../../../core/enums/side.enum.ts";
import { cn } from "../../../core/utils/cn.ts";
import { findCanvas } from "../../../core/utils/focus.ts";
import { usePanelWidth } from "../../../hooks/panel-width.hook.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import CommandButton from "../../generic/command-button/CommandButton.tsx";
import PanelResizer from "../panel-resizer/PanelResizer.tsx";



/**
 * @description
 * A field of code, and what has the keys for one that is on its way
 */
const CODE_FIELD = "[contenteditable='true'], [data-slot=sheet-place]";

/**
 * @description
 * A panel at a side of the stage: a header with its title, or what it is given in its place, its own buttons and the one that collapses it
 * where the top bar has none for it or is far away,
 * what it holds in a part that scrolls by itself, and the edge that resizes it. What it holds is as wide with a scroll bar as without one,
 * which lies in the empty room at the edge, so that nothing in it moves or finds no place as one comes.
 * It is as wide as it was left, or as the window has room for beside the others, and is not rendered at all while it is collapsed.
 * In a window too narrow for the panels beside the stage, as one zoomed to four times its size is, they lie over it,
 * and the one with the focus lies over the others, as the stage does while it has it. None of them lies over the tabs of the open projects.
 * When it collapses with the focus in it, the focus goes to the other button that toggles it, which opens it again,
 * and to the canvas from a field of code in it, as from any field that is left.
 *
 * @param props - The panel props
 * @returns The rendered panel, or null while it is collapsed
 */
function Panel(props: IPanelProps): TNullable<JSX.Element> {
  const { panel, header, actions, bare = false, children } = props;
  const { title, side, command } = PANELS[panel];
  const width = usePanelWidth(panel);
  const collapsed = useSettingsStore(state => state.settings.panels[panel].collapsed);
  const ref = useRef<HTMLElement>(null);

  // The store tells of the collapse before the panel is taken away, while what has the focus is still in it.
  // Left alone, the focus would go with the panel, and the keyboard would start over from the top of the window.
  useEffect(() => useSettingsStore.subscribe((state, previous) => {
    const collapses = state.settings.panels[panel].collapsed && !previous.settings.panels[panel].collapsed;

    if (collapses && ref.current?.contains(document.activeElement)) {
      const toggles = document.querySelectorAll<HTMLElement>(`[data-command="${command}"]`);
      const toggle = Array.from(toggles).find(other => !ref.current?.contains(other));

      (document.activeElement?.matches(CODE_FIELD) === true ? findCanvas() ?? toggle : toggle)?.focus();
    }
  }), [panel, command]);

  if (collapsed) {
    return null;
  }

  return (
    <aside
      ref={ref}
      aria-label={title}
      data-area={panel}
      className={cn(
        "@container relative flex min-w-0 shrink-0 flex-col bg-panel max-sm:absolute max-sm:top-[var(--strip,0px)] max-sm:bottom-0 max-sm:z-20 max-sm:max-w-[calc(100%-3rem)] max-sm:focus-within:z-30",
        side === ESide.LEFT ? "border-r max-sm:left-0" : "border-l max-sm:right-0",
      )}
      style={{ width }}
    >
      <div className={cn("flex h-9 shrink-0 items-center justify-between border-b pr-2", header === undefined ? "pl-3" : "pl-1.5")}>
        <h2 className={header === undefined ? "text-xs font-semibold" : "sr-only"}>{title}</h2>
        {header}

        <div className="flex items-center gap-0.5">
          {actions}

          <div className={cn("flex", bare && "ml-1 sm:hidden")}>
            <CommandButton command={command} small toggles={false} align={side}>
              {side === ESide.LEFT ? <PanelLeftClose /> : <PanelRightClose />}
            </CommandButton>
          </div>
        </div>
      </div>

      {/*
        * What lies under the scroll bar is empty, so a browser that scrolls sideways to what takes the focus is put back before that shows.
        * It is no stop of the Tab key by itself, which Firefox makes of whatever scrolls: what it holds is.
        */}
      <div
        data-area-start=""
        tabIndex={-1}
        className="flex min-h-0 flex-1 flex-col overflow-x-hidden overflow-y-auto outline-none *:w-[100cqw]"
        onScroll={(event) => {
          event.currentTarget.scrollLeft = 0;
        }}
      >
        {children}
      </div>

      <PanelResizer panel={panel} />
    </aside>
  );
}

export default Panel;
