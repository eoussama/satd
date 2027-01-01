import type { JSX } from "react";

import type { IPrefabChangeProps } from "../../../core/types/props/prefab-change.props.type.ts";

import { t } from "@satd/language";
import { Undo2 } from "lucide-react";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * Something that was changed on a copy of a prefab, or by hand on something ready-made, in the list of all that was: what it was changed on and what about it, and the button that puts it back
 *
 * @param props - The prefab change props
 * @returns The rendered change
 */
function PrefabChange(props: IPrefabChangeProps): JSX.Element {
  const { difference: { subject, what }, problem, hint, onPutBack } = props;
  const said = subject === "" ? what : `${subject}: ${what.toLowerCase()}`;

  return (
    <li className="flex h-6 items-center gap-1.5 text-xs">
      {subject !== "" && <span title={subject} className="min-w-0 truncate font-medium">{subject}</span>}
      <span className="min-w-0 flex-1 truncate text-muted-foreground">{what}</span>

      <Tooltip>
        <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("prefabs.prefabChange.putBackSaid", { said })} disabled={problem !== null} focusableWhenDisabled className="text-muted-foreground" onClick={onPutBack} />}>
          <Undo2 className="size-3.5" />
        </TooltipTrigger>

        <TooltipContent align="end">{problem ?? hint}</TooltipContent>
      </Tooltip>
    </li>
  );
}

export default PrefabChange;
