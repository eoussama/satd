import type { JSX } from "react";

import type { IArrangeGroupProps } from "../../../core/types/props/arrange-group.props.type.ts";

import { cn } from "../../../core/utils/cn.ts";
import ArrangeIcon from "../../generic/arrange-icon/ArrangeIcon.tsx";
import CommandButton from "../../generic/command-button/CommandButton.tsx";



/**
 * @description
 * Buttons that arrange the selected TextDraws and belong together, in one box with an outline. Each is the button of its command,
 * and is disabled while that can do nothing, as spreading two against one another is.
 *
 * @param props - The arrange group props
 * @returns The rendered group
 */
function ArrangeGroup(props: IArrangeGroupProps): JSX.Element {
  const { commands, fills = true } = props;

  return (
    <div data-slot="arrange-group" className={cn("flex h-7 items-center justify-evenly rounded-md border border-input bg-stage *:rounded-sm", fills ? "flex-1" : "shrink-0 gap-0.5 px-px")}>
      {commands.map(command => (
        <CommandButton key={command} command={command} small>
          <ArrangeIcon command={command} />
        </CommandButton>
      ))}
    </div>
  );
}

export default ArrangeGroup;
