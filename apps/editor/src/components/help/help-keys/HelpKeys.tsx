import type { JSX } from "react";

import type { ICommandKeysProps } from "../../../core/types/props/command-keys.props.type.ts";

import { useCommand } from "../../../hooks/command.hook.ts";
import { Kbd } from "../../ui/kbd.tsx";



/**
 * @description
 * The shortcut of a command in a text of the help, as the user has it. A command without one is called by its name.
 *
 * @param props - The help keys props
 * @returns The rendered shortcut
 */
function HelpKeys(props: ICommandKeysProps): JSX.Element {
  const { shortcut, title } = useCommand(props.command);

  return shortcut === null ? <b className="font-semibold">{title}</b> : <Kbd className="h-4.5 align-text-bottom">{shortcut}</Kbd>;
}

export default HelpKeys;
