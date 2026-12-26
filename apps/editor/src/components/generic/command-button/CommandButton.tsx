import type { JSX } from "react";

import type { ICommandButtonProps } from "../../../core/types/props/command-button.props.type.ts";

import { ESide } from "../../../core/enums/side.enum.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { Button } from "../../ui/button.tsx";
import { Kbd } from "../../ui/kbd.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * A button that runs a command: an icon, with the command's title as its name
 * and a tooltip that says the title, what the command would act on and its shortcut.
 * It is disabled while the command is not available, and shows as pressed while what the command toggles is on:
 * lit up for most, and filled with the accent for a tool.
 * It carries the id of its command, by which the buttons of one command are found.
 *
 * @param props - The command button props
 * @returns The rendered button
 */
function CommandButton(props: ICommandButtonProps): JSX.Element {
  const { command, children, small = false, tool = false, toggles = true, align } = props;
  const { title, detail, shortcut, available, active, run } = useCommand(command);

  return (
    <Tooltip>
      <TooltipTrigger
        render={(
          <Button
            variant={tool ? "tool" : "ghost"}
            size={small ? "icon-sm" : "icon"}
            aria-label={title}
            aria-pressed={toggles ? active ?? undefined : undefined}
            data-command={command}
            disabled={!available}
            focusableWhenDisabled
            onClick={run}
          />
        )}
      >
        {children}
      </TooltipTrigger>

      <TooltipContent align={align === ESide.LEFT ? "start" : align === ESide.RIGHT ? "end" : "center"}>
        {detail === null ? title : `${title} ${detail}`}
        {shortcut !== null && <Kbd>{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

export default CommandButton;
