import type { IShortcut, TOverrides } from "@satd/keymap";
import type { JSX } from "react";

import type { IShortcutRowProps } from "../../../core/types/props/shortcut-row.props.type.ts";
import type { IShortcutKey } from "../../../core/types/shortcut.type.ts";

import { bindShortcut, rebindShortcut, resetCommand, unbindShortcut } from "@satd/keymap";
import { listWords, t } from "@satd/language";
import { RotateCcw, TriangleAlert, X } from "lucide-react";
import { memo, useState } from "react";
import { COMMAND_DEFAULTS } from "../../../core/consts/keymap.const.ts";
import { takeOverShortcut } from "../../../core/shortcuts/edit.helper.ts";
import { isSameShortcutRow } from "../../../core/shortcuts/rows.helper.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ShortcutRecorder from "../shortcut-recorder/ShortcutRecorder.tsx";



/**
 * @description
 * Write the names of commands as a list people read, as in "Undo, Redo and Duplicate"
 */

/**
 * @description
 * A command in the list of shortcuts: what it is called, and each of its shortcuts as a button that records another in its place,
 * with a button that removes it. After them are the button that adds a shortcut, and the one that gives the command back
 * its defaults once its shortcuts were changed. Every change is kept in the settings as it is made, and in force at once.
 * The name keeps its room however many shortcuts the command has: they go on to another line under the first.
 * Under the command is said of each of its shortcuts what is wrong with it, if anything:
 * that another command has it too, with which of them it runs and a button that takes it over for this one,
 * or that the browser keeps it for itself. A screen reader is told that by the row that has the focus alone: the other command says the same of it from its own.
 *
 * @param props - The shortcut row props
 * @returns The rendered row
 */
function ShortcutRow(props: IShortcutRowProps): JSX.Element {
  const { command, title, keys, changed } = props.row;
  const [isGoneTo, setIsGoneTo] = useState(false);

  /**
   * @description
   * Change the user's own shortcuts, and keep them in the settings
   *
   * @param make - Makes the changed shortcuts out of the ones the settings have
   */
  const change = (make: (overrides: TOverrides) => TOverrides): void => {
    const { settings, setShortcuts } = useSettingsStore.getState();

    setShortcuts(make(settings.shortcuts));
  };

  /**
   * @description
   * Put a recorded shortcut in the place of one of the command, or after them when it is added
   *
   * @param key - The shortcut it takes the place of, or null when it is added
   * @param shortcut - The shortcut that was recorded
   */
  const onRecord = (key: IShortcutKey | null, shortcut: IShortcut): void => {
    change(overrides => key === null
      ? bindShortcut(COMMAND_DEFAULTS, overrides, command, shortcut)
      : rebindShortcut(COMMAND_DEFAULTS, overrides, command, key.shortcut, shortcut));
  };

  return (
    <li data-command={command} className="flex flex-col rounded-md px-2 py-0.5 focus-within:bg-muted/60 hover:bg-muted/60" onFocus={() => setIsGoneTo(true)} onBlur={() => setIsGoneTo(false)}>
      <div className="flex min-h-7 items-start gap-3">
        <span className="min-w-36 flex-1 truncate leading-7">{title}</span>

        <div className="flex min-w-0 flex-wrap items-center justify-end gap-x-1.5 gap-y-1 py-0.5">
          {keys.map(key => (
            <span key={key.id} className="flex items-center gap-px">
              <ShortcutRecorder label={key.label} name={t("settings.changeLabelAShortcutOfTitle", { label: key.label, title })} onRecord={shortcut => onRecord(key, shortcut)} />

              <Tooltip>
                <TooltipTrigger
                  render={(
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      aria-label={t("settings.shortcutRow.removeLabelFromTitle", { label: key.label, title })}
                      onClick={() => change(overrides => unbindShortcut(COMMAND_DEFAULTS, overrides, command, key.shortcut))}
                    />
                  )}
                >
                  <X className="size-3.5" />
                </TooltipTrigger>

                <TooltipContent>{t("settings.removeTheShortcut")}</TooltipContent>
              </Tooltip>
            </span>
          ))}

          <ShortcutRecorder label={null} name={t("settings.addAShortcutToTitle", { title })} onRecord={shortcut => onRecord(null, shortcut)} />

          <Tooltip>
            <TooltipTrigger
              render={(
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("settings.resetTheShortcutsOfTitle", { title })}
                  disabled={!changed}
                  className="data-disabled:invisible"
                  onClick={() => change(overrides => resetCommand(overrides, command))}
                />
              )}
            >
              <RotateCcw className="size-3.5" />
            </TooltipTrigger>

            <TooltipContent>{t("settings.resetToTheDefault")}</TooltipContent>
          </Tooltip>
        </div>
      </div>

      <div aria-live={isGoneTo ? "polite" : "off"}>
        {keys.map(key => key.conflict !== null && (
          <p key={`conflict ${key.id}`} data-slot="shortcut-conflict" className="flex min-h-7 items-center gap-1.5 text-xs text-muted-foreground">
            <TriangleAlert className="size-3.5 shrink-0 text-warning" />
            <span className="min-w-0 flex-1">{t("settings.labelIsAlsoAShortcutOfRivals", { label: key.label, rivals: listWords(key.conflict.rivals), runner: key.conflict.runner })}</span>

            <Button
              variant="outline"
              size="sm"
              aria-label={t("settings.takeOverLabelForTitle", { label: key.label, title })}
              onClick={() => change(overrides => takeOverShortcut(COMMAND_DEFAULTS, overrides, command, key.shortcut))}
            >
              {t("settings.shortcutRow.takeOver")}
            </Button>
          </p>
        ))}

        {keys.map(key => key.reserved !== null && (
          <p key={`reserved ${key.id}`} data-slot="shortcut-reserved" className="flex min-h-6 items-center gap-1.5 text-xs text-muted-foreground">
            <TriangleAlert className="size-3.5 shrink-0 text-warning" />
            <span className="min-w-0 flex-1">{t("settings.labelMayNeverReachTheEditorReserved", { label: key.label, reserved: key.reserved })}</span>
          </p>
        ))}
      </div>
    </li>
  );
}

// The list is made anew at every change of a shortcut: a command renders again only when what it shows is no longer the same.
export default memo(ShortcutRow, (previous, next) => isSameShortcutRow(previous.row, next.row));
