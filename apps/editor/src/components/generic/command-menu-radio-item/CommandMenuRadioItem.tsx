import type { JSX } from "react";

import type { ICommandMenuRadioItemProps } from "../../../core/types/props/command-menu-radio-item.props.type.ts";

import { useCommand } from "../../../hooks/command.hook.ts";
import { DropdownMenuRadioItem, DropdownMenuShortcut } from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * An item of a menu that runs a command which sets one of a few values: a check while the group it is in has that value,
 * the command's title or what the menu says in its place, and its shortcut at the end. It closes the menu,
 * and is disabled while the command is not available.
 *
 * @param props - The command menu radio item props
 * @returns The rendered item
 */
function CommandMenuRadioItem(props: ICommandMenuRadioItemProps): JSX.Element {
  const { command, value, label } = props;
  const { title, shortcut, available, run } = useCommand(command);

  return (
    <DropdownMenuRadioItem value={value} disabled={!available} closeOnClick onClick={run}>
      {label ?? title}
      {shortcut !== null && <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut>}
    </DropdownMenuRadioItem>
  );
}

export default CommandMenuRadioItem;
