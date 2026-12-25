import type { TCommand } from "../core/enums/command.enum.ts";
import type { ICommandView } from "../core/types/command.type.ts";

import { invariant } from "@eoussama/core";
import { useCallback, useSyncExternalStore } from "react";
import { findCommand, runCommand } from "../core/commands/command.helper.ts";
import { formatCommandShortcut } from "../core/commands/keymap.helper.ts";
import { KEYMAP } from "../core/consts/keymap.const.ts";
import { getPlatform } from "../core/utils/platform.ts";
import { subscribeToStores } from "../state/stores.helper.ts";



/**
 * @description
 * Read a command the way a button or a menu item shows it, and keep it up to date.
 * What uses it renders again only when something it shows changes: whether the command is available,
 * whether what it toggles is on, or what it would act on.
 *
 * @param id - The id of the command
 * @returns The command as it is now, with the way to run it
 */
export function useCommand(id: TCommand): ICommandView {
  const command = findCommand(id);

  invariant(command, `The editor has no command under the id ${id}`);

  const available = useSyncExternalStore(subscribeToStores, command.isAvailable);
  const active = useSyncExternalStore(subscribeToStores, () => command.isActive?.() ?? null);
  const detail = useSyncExternalStore(subscribeToStores, () => command.detail?.() ?? null);
  const run = useCallback(() => void runCommand(id), [id]);

  return {
    title: command.title,
    detail,
    shortcut: formatCommandShortcut(KEYMAP, id, getPlatform()),
    available,
    active,
    run,
  };
}
