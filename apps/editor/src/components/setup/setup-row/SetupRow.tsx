import type { JSX } from "react";

import type { ISetupRowProps } from "../../../core/types/props/setup-row.props.type.ts";

import { useId } from "react";
import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * A row of the setup, as those of the settings are: what is chosen and what that is for at its start, and what it is chosen with at its end.
 * Cards and pictures are under the words, over the whole width, and so is anything where the window is as narrow as a phone.
 *
 * @param props - The setup row props
 * @returns The rendered row
 */
function SetupRow(props: ISetupRowProps): JSX.Element {
  const { label, hint, isWide = false, children } = props;
  const id = useId();

  return (
    <div role="group" aria-labelledby={`${id}-label`} aria-describedby={`${id}-hint`} data-slot="setup-row" className={cn("grid gap-y-2", !isWide && "min-h-9 grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 max-sm:grid-cols-1 max-sm:justify-items-start")}>
      <div className="flex min-w-0 flex-col">
        <span id={`${id}-label`} className="font-medium">{label}</span>
        <span id={`${id}-hint`} className="text-xs text-pretty text-muted-foreground">{hint}</span>
      </div>

      {children}
    </div>
  );
}

export default SetupRow;
