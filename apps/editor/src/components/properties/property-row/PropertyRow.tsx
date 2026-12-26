import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { IPropertyRowProps } from "../../../core/types/props/property-row.props.type.ts";

import { cn } from "../../../core/utils/cn.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import IgnoredMark from "../ignored-mark/IgnoredMark.tsx";



/**
 * @description
 * A row of the properties panel: the name of a property, and its fields after it, which stand under one another in a panel too narrow for them.
 * A property the game ignores for what is selected is left out, unless the settings have it shown. It is then marked
 * beside its name, with why, and dimmed as a whole, its name included, until the pointer or the focus is in it:
 * its fields still take every change, since the value is kept and exported. For somebody whose system asks for more contrast
 * it is not dimmed, and the mark alone says it.
 *
 * @param props - The property row props
 * @returns The rendered row, or null when the property is left out
 */
function PropertyRow(props: IPropertyRowProps): TNullable<JSX.Element> {
  const { label, ignored = null, note, wide = false, tall = false, children } = props;
  const shown = useSettingsStore(state => ignored === null || state.settings.editor.showIgnored);

  if (!shown) {
    return null;
  }

  return (
    <div data-slot="property-row" data-ignored={ignored === null ? undefined : ""} className={cn("grid gap-x-1.5", tall ? "items-start" : "items-center", wide ? "grid-cols-[minmax(0,1fr)_auto]" : "grid-cols-[4.75rem_minmax(0,1fr)]", ignored !== null && "opacity-50 focus-within:opacity-100 hover:opacity-100 contrast-more:opacity-100")}>
      <div className="flex h-6 min-w-0 items-center gap-0.5 text-xs text-muted-foreground">
        <span className="truncate" title={label}>{label}</span>
        {ignored !== null && <IgnoredMark subject={label} reason={ignored} />}
        {note}
      </div>

      <div className={cn("flex min-h-6 min-w-0 flex-wrap items-center gap-1.5", wide && "flex-row-reverse")}>
        {children}
      </div>
    </div>
  );
}

export default PropertyRow;
