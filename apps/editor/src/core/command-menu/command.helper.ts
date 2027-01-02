import type { TNullable } from "@eoussama/core";
import type { IShortcut } from "@satd/keymap";

import type { ICommand } from "../types/command.type.ts";
import type { IMenuItem, IMenuListing, IMenuPage } from "../types/menu.type.ts";
import type { IShortcutRow } from "../types/shortcut.type.ts";

import { isDefined } from "@eoussama/core";
import { bindShortcut, rebindShortcut, resetCommand, unbindShortcut } from "@satd/keymap";
import { t } from "@satd/language";
import { EAxis } from "@satd/snap";

import { useSettingsStore } from "../../state/settings.state.ts";
import { canRun } from "../commands/command.helper.ts";
import { readContexts } from "../commands/context.helper.ts";
import { formatCommandShortcut } from "../commands/keymap.helper.ts";
import { COMMAND_GROUP_TITLES } from "../consts/command-group.const.ts";
import { COMMANDS } from "../consts/commands.const.ts";
import { GUIDE_LEVELS } from "../consts/guide.const.ts";
import { HUD_OFFERS } from "../consts/hud.const.ts";
import { COMMAND_DEFAULTS } from "../consts/keymap.const.ts";
import { ECommandGroup } from "../enums/command-group.enum.ts";
import { ECommand } from "../enums/command.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EMenuPress } from "../enums/menu-press.enum.ts";
import { ERecording } from "../enums/recording.enum.ts";
import { takeOverShortcut } from "../shortcuts/edit.helper.ts";
import { getKeymap } from "../shortcuts/keymap.helper.ts";
import { readRecording } from "../shortcuts/record.helper.ts";
import { toShortcutGroups } from "../shortcuts/rows.helper.ts";
import { joinNames } from "../utils/names.ts";
import { getPlatform } from "../utils/platform.ts";
import { toControlPage } from "./control.helper.ts";
import { GUIDE_CONTROLS } from "./guide.helper.ts";
import { explainCommand } from "./reason.helper.ts";
import { filterSections } from "./search.helper.ts";



/**
 * @description
 * What some commands do that something else in the menu does too under another name
 */
const TWINS: Readonly<Partial<Record<string, string>>> = {
  [ECommand.TOGGLE_GRID]: "view.grid",
  [ECommand.TOGGLE_RULERS]: "view.rulers",
  [ECommand.TOGGLE_GUIDES]: "view.guides",
  [ECommand.NEW_HORIZONTAL_GUIDE]: GUIDE_LEVELS[EAxis.Y],
  [ECommand.NEW_VERTICAL_GUIDE]: GUIDE_LEVELS[EAxis.X],
  [ECommand.TOGGLE_SNAPPING]: "view.snapping",
  ...Object.fromEntries(HUD_OFFERS.map(({ command, part }) => [command, `hud.${part}`])),
};

/**
 * @description
 * What some commands open the menu for, which is a level more where the menu is open already
 */
const LEVELS: Readonly<Partial<Record<string, string>>> = {
  [ECommand.NEW_HORIZONTAL_GUIDE]: GUIDE_LEVELS[EAxis.Y],
  [ECommand.NEW_VERTICAL_GUIDE]: GUIDE_LEVELS[EAxis.X],
};

/**
 * @description
 * Check if a command turns something on and off that can be seen to change while the menu is open. One that opens and closes a dialog
 * takes the place of the menu, and a tool is taken up to be used.
 *
 * @param command - The command
 * @returns True if it is listed as a switch, false otherwise
 */
function isSwitch(command: ICommand): boolean {
  return command.isActive !== undefined && command.group !== ECommandGroup.FILE && command.group !== ECommandGroup.TOOL;
}

/**
 * @description
 * Make the row that runs a command. It runs the command the way a button does, and says why it cannot when it cannot.
 * One that has something typed in the menu opens the level for it.
 *
 * @param command - The command
 * @returns The item
 */
function toCommandItem(command: ICommand): IMenuItem {
  const { id, group } = command;
  const title = command.toTitle?.() ?? command.title;
  // It is found by what it is called at other times as well.
  const words = title === command.title ? command.words : [command.title, command.words].filter(isDefined).join(", ");
  const detail = command.detail?.() ?? null;
  const available = canRun(command);
  const active = isSwitch(command) ? command.isActive?.() : undefined;
  const level = GUIDE_CONTROLS.find(control => control.id === LEVELS[id]);

  return {
    id: `command:${id}`,
    title: detail === null ? title : `${title} ${detail}`,
    group: EMenuGroup.COMMANDS,
    words,
    place: COMMAND_GROUP_TITLES[group],
    active,
    shortcut: formatCommandShortcut(getKeymap(useSettingsStore.getState().settings.shortcuts), id, getPlatform(), readContexts()),
    problem: available ? null : explainCommand(command),
    twin: TWINS[id],
    // What takes the keys as it opens takes them from the menu.
    stays: active === undefined || command.takeKeys !== undefined ? undefined : true,
    open: level === undefined ? undefined : () => toControlPage(level),
    run: () => {
      command.run();
      command.takeKeys?.();
    },
    said: active === undefined ? undefined : () => t("common.titleIsState", { title, state: command.isActive?.() === true ? t("common.on") : t("common.off") }),
  };
}

/**
 * @description
 * List every command of the editor, in the order of the registry, but for the one that opens the menu itself
 *
 * @returns The items
 */
export function listCommandItems(): ReadonlyArray<IMenuItem> {
  return COMMANDS.filter(command => command.id !== ECommand.COMMAND_MENU).map(toCommandItem);
}

/**
 * @description
 * Change the user's own shortcuts, and keep them in the settings
 *
 * @param make - Makes the new ones out of the ones there are
 */
function changeShortcuts(make: (overrides: ReturnType<typeof readOverrides>) => ReturnType<typeof readOverrides>): void {
  useSettingsStore.getState().setShortcuts(make(readOverrides()));
}

/**
 * @description
 * Read the user's own shortcuts
 *
 * @returns The shortcuts of each command the user changed
 */
function readOverrides(): Parameters<typeof getKeymap>[0] {
  return useSettingsStore.getState().settings.shortcuts;
}

/**
 * @description
 * Read a command with its shortcuts, the way the settings list it
 *
 * @param command - The command
 * @returns The command with its shortcuts and what is wrong with any of them
 */
function readRow(command: ICommand): IShortcutRow {
  const overrides = readOverrides();
  const rows = toShortcutGroups(COMMANDS, getKeymap(overrides), overrides, getPlatform()).flatMap(group => group.rows);

  return rows.find(row => row.command === command.id) ?? { command: command.id, title: command.title, keys: [], changed: false };
}

/**
 * @description
 * Make the level that waits for a shortcut to be pressed. The next one is taken, whatever it does otherwise, and Escape alone goes back.
 *
 * @param command - The command the shortcut is for
 * @param replaced - The shortcut it takes the place of, or null when it is added
 * @returns The level
 */
function toRecordingPage(command: ICommand, replaced: TNullable<IShortcut>): IMenuPage {
  return {
    id: `shortcut:${command.id}:press`,
    title: t("common.pressAShortcut"),
    placeholder: t("commandMenu.pressAShortcutForTitle", { title: command.title }),
    list: () => ({ sections: [], note: t("commandMenu.pressTheKeysTogetherEscapeGoesBack") }),
    press: (event) => {
      const { step, shortcut } = readRecording(event, getPlatform());

      if (step === ERecording.CANCEL || step === ERecording.LEAVE) {
        return EMenuPress.LEAVE;
      }

      if (shortcut === null) {
        return EMenuPress.WAIT;
      }

      changeShortcuts(overrides => replaced === null
        ? bindShortcut(COMMAND_DEFAULTS, overrides, command.id, shortcut)
        : rebindShortcut(COMMAND_DEFAULTS, overrides, command.id, replaced, shortcut));

      return EMenuPress.DONE;
    },
  };
}

/**
 * @description
 * List what can be done with the shortcuts of a command: change and remove each, take one over that another command has too,
 * add one, and give the command back the ones it came with
 *
 * @param command - The command
 * @param text - What is typed
 * @returns What to list, with what is wrong with any of the shortcuts
 */
function listShortcutActions(command: ICommand, text: string): IMenuListing {
  const row = readRow(command);
  const group = EMenuGroup.SHORTCUTS;
  const base = `shortcut:${command.id}`;
  const conflict = row.keys.find(key => key.conflict !== null);
  const reserved = row.keys.find(key => key.reserved !== null);
  const rows: ReadonlyArray<IMenuItem> = [
    ...row.keys.map(key => ({ id: `${base}:change:${key.id}`, group, title: t("common.changeName", { name: key.label }), open: () => toRecordingPage(command, key.shortcut) })),
    { id: `${base}:add`, group, title: t("common.addAShortcut"), open: () => toRecordingPage(command, null) },
    ...row.keys.flatMap(key => key.conflict === null
      ? []
      : [{
          id: `${base}:take:${key.id}`,
          group,
          title: t("commandMenu.command.takeLabelOver", { label: key.label }),
          value: t("common.fromName", { name: joinNames(key.conflict.rivals) }),
          stays: true,
          run: () => changeShortcuts(overrides => takeOverShortcut(COMMAND_DEFAULTS, overrides, command.id, key.shortcut)),
        }]),
    ...row.keys.map(key => ({
      id: `${base}:remove:${key.id}`,
      group,
      title: t("common.removeName", { name: key.label }),
      stays: true,
      run: () => changeShortcuts(overrides => unbindShortcut(COMMAND_DEFAULTS, overrides, command.id, key.shortcut)),
    })),
    ...row.changed ? [{ id: `${base}:reset`, group, title: t("common.resetToTheDefault"), stays: true, run: () => changeShortcuts(overrides => resetCommand(overrides, command.id)) }] : [],
  ];
  const listing = filterSections([{ title: null, rows }], text);

  if (text.trim() !== "" || (conflict ?? reserved) === undefined) {
    return listing;
  }

  return {
    ...listing,
    note: conflict?.conflict != null
      ? t("common.labelIsAlsoAShortcutOfRivalsIt", { label: conflict.label, rivals: joinNames(conflict.conflict.rivals), runner: conflict.conflict.runner })
      : t("common.labelMayNeverReachTheEditor", { label: reserved?.label ?? "", reason: reserved?.reserved ?? "" }),
  };
}

/**
 * @description
 * List every command by its shortcut, to change it. They are found by the name of the command.
 *
 * @returns The items
 */
export function listShortcutItems(): ReadonlyArray<IMenuItem> {
  const overrides = readOverrides();

  return toShortcutGroups(COMMANDS, getKeymap(overrides), overrides, getPlatform()).flatMap(({ title: place, rows }) => rows.flatMap((row) => {
    const command = COMMANDS.find(({ id }) => id === row.command);

    return command === undefined
      ? []
      : [{
          id: `shortcut:${row.command}`,
          title: t("commandMenu.command.shortcutOfTitle", { title: row.title }),
          group: EMenuGroup.SHORTCUTS,
          words: t("commandMenu.changeTheShortcutKeyHotkeyBinding"),
          place,
          rare: true,
          shortcut: row.keys.length === 0 ? null : row.keys.map(key => key.label).join(", "),
          open: () => ({
            id: `shortcut:${row.command}`,
            title: t("commandMenu.command.shortcutOfTitle", { title: row.title }),
            placeholder: t("commandMenu.changeAddOrRemoveAShortcut"),
            list: (text: string) => listShortcutActions(command, text),
          }),
        }];
  }));
}
