import type { JSX } from "react";

import type { IPlaySwitchProps } from "../../../core/types/props/play-switch.props.type.ts";

import { useId } from "react";
import { Switch } from "../../ui/switch.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * A switch in the bar of the preview, after what it switches. A click on the words switches it too, and its tooltip says what it does.
 *
 * @param props - The play switch props
 * @returns The rendered switch
 */
function PlaySwitch(props: IPlaySwitchProps): JSX.Element {
  const { label, hint, checked, onChange } = props;
  const id = useId();

  return (
    <div className="flex h-6 items-center whitespace-nowrap">
      <label htmlFor={`${id}-switch`} className="cursor-pointer pr-2">{label}</label>

      <Tooltip>
        <TooltipTrigger render={<Switch id={`${id}-switch`} aria-label={label} aria-describedby={`${id}-hint`} checked={checked} onCheckedChange={onChange} />} />
        <TooltipContent>{hint}</TooltipContent>
      </Tooltip>

      <span id={`${id}-hint`} hidden>{hint}</span>
    </div>
  );
}

export default PlaySwitch;
