import type { JSX } from "react";

import type { IPrefabChangeProps } from "../../../core/types/props/prefab-change.props.type.ts";

import { Undo2 } from "lucide-react";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * Something that was changed on a copy of a prefab, in the list of all that was: what it was changed on and what about it, and the button that puts it back
 *
 * @param props - The prefab change props
 * @returns The rendered change
 */
function PrefabChange(props: IPrefabChangeProps): JSX.Element {
  const { difference: { subject, what }, available, onPutBack } = props;
  const said = subject === "" ? what : `${subject}: ${what.toLowerCase()}`;
  const hint = available ? "Put it back as the prefab has it" : "It is brought up to date first";

  return (
    <li className="flex h-6 items-center gap-1.5 text-xs">
      {subject !== "" && <span title={subject} className="min-w-0 truncate font-medium">{subject}</span>}
      <span className="min-w-0 flex-1 truncate text-muted-foreground">{what}</span>

      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={`Put back ${said}`} disabled={!available} focusableWhenDisabled className="text-muted-foreground" onClick={onPutBack} />}>
          <Undo2 className="size-3.5" />
        </TooltipTrigger>

        <TooltipContent align="end">{hint}</TooltipContent>
      </Tooltip>
    </li>
  );
}

export default PrefabChange;
