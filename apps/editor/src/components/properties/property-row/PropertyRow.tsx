import type { JSX } from "react";

import type { IPropertyRowProps } from "../../../core/types/props/property-row.props.type.ts";

import { cn } from "../../../core/utils/cn.ts";
import IgnoredMark from "../ignored-mark/IgnoredMark.tsx";



/**
 * @description
 * A row of the properties panel: the name of a property, and its fields after it.
 * A property the game ignores for what is selected is marked beside its name, with why, and its fields are dimmed:
 * they still take every change, since the value is kept and exported.
 *
 * @param props - The property row props
 * @returns The rendered row
 */
function PropertyRow(props: IPropertyRowProps): JSX.Element {
  const { label, ignored = null, children } = props;

  return (
    <div data-slot="property-row" data-ignored={ignored === null ? undefined : ""} className="grid min-h-6 grid-cols-[5.5rem_minmax(0,1fr)] items-center gap-x-2">
      <div className="flex min-w-0 items-center gap-0.5 text-xs text-muted-foreground">
        <span className="truncate" title={label}>{label}</span>
        {ignored !== null && <IgnoredMark subject={label} reason={ignored} />}
      </div>

      <div className={cn("flex min-w-0 items-center gap-1.5", ignored !== null && "opacity-50 focus-within:opacity-100 hover:opacity-100")}>
        {children}
      </div>
    </div>
  );
}

export default PropertyRow;
