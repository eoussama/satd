import type { TNullable } from "@eoussama/core";
import type { JSX } from "react";

import type { ICommandKeysProps } from "../../../core/types/props/command-keys.props.type.ts";

import { useCommand } from "../../../hooks/command.hook.ts";
import { Kbd } from "../../ui/kbd.tsx";



/**
 * @description
 * The shortcut of a command, as the user has it now, for the tooltip of something that does what the command does and is no button of it.
 * It follows the stores by itself: in a tooltip, that is only while the tooltip is open.
 *
 * @param props - The command keys props
 * @returns The rendered shortcut, or nothing when the command has none
 */
function CommandKeys(props: ICommandKeysProps): TNullable<JSX.Element> {
  const { shortcut } = useCommand(props.command);

  return shortcut === null ? null : <Kbd>{shortcut}</Kbd>;
}

export default CommandKeys;
