import type { JSX } from "react";

import type { ICommandTextButtonProps } from "../../../core/types/props/command-text-button.props.type.ts";

import { useCommand } from "../../../hooks/command.hook.ts";
import { Button } from "../../ui/button.tsx";
import { Kbd } from "../../ui/kbd.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * A button that runs a command and says it in words, for one that has the room. Its tooltip says what it does to what, with the shortcut of the command.
 * It is disabled while the command is not available, and carries its id as the button with an icon does.
 *
 * @param props - The command text button props
 * @returns The rendered button
 */
function CommandTextButton(props: ICommandTextButtonProps): JSX.Element {
  const { command, hint } = props;
  const { title, shortcut, available, run } = useCommand(command);

  return (
    <Tooltip>
      <TooltipTrigger
        render={<Button variant="outline" size="sm" className="flex-1" data-command={command} disabled={!available} focusableWhenDisabled onClick={run} />}
      >
        {title}
      </TooltipTrigger>

      <TooltipContent>
        {hint}
        {shortcut !== null && <Kbd>{shortcut}</Kbd>}
      </TooltipContent>
    </Tooltip>
  );
}

export default CommandTextButton;
