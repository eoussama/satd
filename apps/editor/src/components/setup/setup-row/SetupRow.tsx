import type { JSX } from "react";

import type { ISetupRowProps } from "../../../core/types/props/setup-row.props.type.ts";

import { useId } from "react";



/**
 * @description
 * A row of the setup: what is chosen and what that is for at its start, and what it is chosen with beside them, or under them where the window is narrow
 *
 * @param props - The setup row props
 * @returns The rendered row
 */
function SetupRow(props: ISetupRowProps): JSX.Element {
  const { label, hint, children } = props;
  const id = useId();

  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`} data-slot="setup-row" className="grid grid-cols-[9.5rem_minmax(0,1fr)] items-start gap-x-4 gap-y-1.5 max-sm:grid-cols-1">
      <div className="flex min-w-0 flex-col">
        <span id={`${id}-label`} className="leading-6 font-medium">{label}</span>
        <span id={`${id}-hint`} className="text-xs text-pretty text-muted-foreground">{hint}</span>
      </div>

      {children}
    </div>
  );
}

export default SetupRow;
