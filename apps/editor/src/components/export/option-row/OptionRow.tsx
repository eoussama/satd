import type { JSX } from "react";

import type { IOptionRowProps } from "../../../core/types/props/option-row.props.type.ts";



/**
 * @description
 * A row of the options of an export: what the option is called with its control at the end of the line,
 * and under them what the option does as it is. A control that has no room there goes on the next line.
 *
 * @param props - The option row props
 * @returns The rendered row
 */
function OptionRow(props: IOptionRowProps): JSX.Element {
  const { label, hint, hintId, children } = props;

  return (
    <div data-slot="option-row" className="flex flex-col gap-1 py-1.5">
      <div className="flex min-h-6 flex-wrap items-center justify-between gap-x-3 gap-y-1">
        <span className="shrink-0">{label}</span>
        {children}
      </div>

      <p id={hintId} className="text-xs text-pretty text-muted-foreground">{hint}</p>
    </div>
  );
}

export default OptionRow;
