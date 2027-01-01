import type { JSX } from "react";

import type { ICommandMenuItemProps } from "../../../core/types/props/command-menu-item.props.type.ts";

import { useCommand } from "../../../hooks/command.hook.ts";
import { DropdownMenuItem, DropdownMenuShortcut } from "../../ui/dropdown-menu.tsx";



/**
 * @description
 * An item of a menu that runs a command: an icon, the command's title or the label it is given in its place, and its shortcut at the end.
 * It is disabled while the command is not available. One that takes something away is red, as every such item of a menu is.
 *
 * @param props - The command menu item props
 * @returns The rendered item
 */
function CommandMenuItem(props: ICommandMenuItemProps): JSX.Element {
  const { command, label, isDestructive = false, hasShortcut = true, children } = props;
  const { title, shortcut, available, run } = useCommand(command);

  return (
    <DropdownMenuItem variant={isDestructive ? "destructive" : "default"} disabled={!available} onClick={run}>
      {children}
      {label ?? title}
      {hasShortcut && shortcut !== null && <DropdownMenuShortcut>{shortcut}</DropdownMenuShortcut>}
    </DropdownMenuItem>
  );
}

export default CommandMenuItem;
