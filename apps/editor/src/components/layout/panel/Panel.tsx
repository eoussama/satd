import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IPanelProps } from "../../../core/types/props/panel.props.type.ts";

import { useEffect, useRef } from "react";
import { getPanelCommand } from "../../../core/panel/panel.helper.ts";
import { findCanvas, holdsFocus } from "../../../core/utils/focus.ts";
import { usePanelWidth } from "../../../hooks/panel-width.hook.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";



/**
 * @description
 * A field of code, and what has the keys for one that is on its way
 */
const CODE_FIELD = "[contenteditable='true'], [data-slot=sheet-place]";

/**
 * @description
 * A panel at the right of the stage, which holds one part or several under one another. What closes it is in a bar over the stage.
 * It is as wide as it was left, or as the window has room for beside the other one, and is not rendered at all while it is closed.
 * In a window too narrow for the panels beside the stage, as one zoomed to four times its size is, they lie over it,
 * and the one with the focus lies over the other, as the stage does once the keyboard goes to it. None of them lies over the bar over the stage, nor over the toolbox.
 * When it closes with the focus in it, or in what is open for a field in it, the focus goes to the button that toggles it, which opens it again,
 * and to the canvas from a field of code in it, as from any field that is left.
 *
 * @param props - The panel props
 * @returns The rendered panel, or null while it is closed
 */
function Panel(props: IPanelProps): TNullable<JSX.Element> {
  const { panel, children } = props;
  const width = usePanelWidth(panel);
  const collapsed = useSettingsStore(state => state.settings.panels[panel].collapsed);
  const command = useSettingsStore(state => getPanelCommand(state.settings, panel));
  const ref = useRef<HTMLDivElement>(null);

  // The store tells that it closes before the panel is taken away, while what has the focus is still in it.
  // Left alone, the focus would go with the panel, and the keyboard would start over from the top of the window.
  useEffect(() => useSettingsStore.subscribe((state, previous) => {
    const closes = state.settings.panels[panel].collapsed && !previous.settings.panels[panel].collapsed;

    if (closes && holdsFocus(ref.current)) {
      const toggles = document.querySelectorAll<HTMLElement>(`[data-command="${command}"]`);
      const toggle = Array.from(toggles).find(other => !ref.current?.contains(other));

      (document.activeElement?.matches(CODE_FIELD) === true ? findCanvas() ?? toggle : toggle)?.focus();
    }
  }), [panel, command]);

  if (collapsed) {
    return null;
  }

  return (
    <div
      ref={ref}
      data-slot="panel"
      data-panel={panel}
      className="@container relative flex min-w-0 shrink-0 flex-col border-l bg-panel max-md:absolute max-md:top-8 max-md:right-0 max-md:bottom-0 max-md:z-20 max-md:max-w-[calc(100%-2.75rem)] max-md:focus-within:z-30"
      style={{ width }}
    >
      {children}
    </div>
  );
}

export default Panel;
