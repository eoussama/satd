import type { JSX } from "react";

import type { ICommandMenuCheckboxItemProps } from "../../../core/types/props/command-menu-checkbox-item.props.type.ts";

import { useCommand } from "../../../hooks/command.hook.ts";
import { DropdownMenuCheckboxItem, DropdownMenuShortcut } from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * An item of a menu that runs a command which toggles something: a check while what it toggles is on,
 * the command's title or what the menu says in its place, and its shortcut at the end. The menu stays open when it is clicked,
 * so that several things can be toggled in one go. It is disabled while the command is not available.
 *
 * @param props - The command menu checkbox item props
 * @returns The rendered item
 */
function CommandMenuCheckboxItem(props: ICommandMenuCheckboxItemProps): JSX.Element {
  const { command, label } = props;
  const { title, shortcut, available, active, run } = useCommand(command);

  return (
    <DropdownMenuCheckboxItem checked={active === true} disabled={!available} onCheckedChange={run}>
      {label ?? title}
      {shortcut !== null && <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut>}
    </DropdownMenuCheckboxItem>
  );
}

export default CommandMenuCheckboxItem;
