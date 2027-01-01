import type { JSX } from "react";

import type { IShortcutQuery } from "../../../core/types/shortcut.type.ts";

import { t } from "@satd/language";
import { RotateCcw } from "lucide-react";
import { useDeferredValue, useMemo, useState } from "react";
import { COMMANDS } from "../../../core/consts/commands.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { resetShortcuts } from "../../../core/settings/file.helper.ts";
import { filterShortcutGroups, omitShortcutRow, toShortcutGroups } from "../../../core/shortcuts/rows.helper.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { useKeymap } from "../../../hooks/keymap.hook.ts";
import { useAppStore } from "../../../state/app.state.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ShortcutRow from "../shortcut-row/ShortcutRow.tsx";
import ShortcutSearch from "../shortcut-search/ShortcutSearch.tsx";



/**
 * @description
 * How many groups are there as the settings open, which have more commands than fit in the dialog
 */
const FIRST_GROUPS = 2;

/**
 * @description
 * The shortcuts section of the settings: every command of the editor under the name of its group, with its shortcuts.
 * The command that installs the editor is among them only where the browser offers to install it.
 * Over the list are the field that searches it, by name or by pressing a shortcut, and the button that gives every command
 * back the shortcuts it started with, which asks first unless the settings say not to, and can be taken back from a toast.
 * The list scrolls under them. It is long, so the settings open with as much of it as is in view, and the rest follows right after.
 * How many commands a search finds is said to a screen reader, and that it finds none to everybody.
 * Each change is in force at once, here and everywhere a shortcut is shown.
 *
 * @returns The rendered section
 */
function ShortcutsSettings(): JSX.Element {
  const overrides = useSettingsStore(state => state.settings.shortcuts);
  const keymap = useKeymap();
  const [query, setQuery] = useState<IShortcutQuery>({ text: "", shortcut: null });
  const installable = useAppStore(state => state.installable);

  const groups = useMemo(() => {
    const all = toShortcutGroups(COMMANDS, keymap, overrides, getPlatform());

    return installable ? all : omitShortcutRow(all, ECommand.INSTALL);
  }, [keymap, overrides, installable]);

  const found = filterShortcutGroups(groups, query);
  const count = found.reduce((sum, group) => sum + group.rows.length, 0);
  const isSearched = query.text !== "" || query.shortcut !== null;
  const isWhole = useDeferredValue(true, false);
  const shown = isWhole || isSearched ? found : found.slice(0, FIRST_GROUPS);

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b px-4 py-3">
        <ShortcutSearch query={query} onChange={setQuery} />

        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" disabled={Object.keys(overrides).length === 0} focusableWhenDisabled onClick={() => void resetShortcuts()} />}>
            <RotateCcw className="size-3.5" />
            {t("settings.shortcutsSettings.resetAll")}
          </TooltipTrigger>

          <TooltipContent>{t("settings.giveEveryCommandBackItsDefaultShortcuts")}</TooltipContent>
        </Tooltip>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {shown.map(group => (
          <section key={group.group} aria-label={group.title} className="pb-2">
            <h3 className="flex h-7 items-center px-2 text-xs font-semibold text-muted-foreground">{group.title}</h3>

            <ul className="flex flex-col">
              {group.rows.map(row => <ShortcutRow key={row.command} row={row} />)}
            </ul>
          </section>
        ))}

        <p role="status" className={count === 0 ? "px-2 py-6 text-center text-muted-foreground" : "sr-only"}>
          {count === 0 ? t("settings.noCommandFound") : isSearched && t("settings.countCommandsFound", { count })}
        </p>
      </div>
    </div>
  );
}

export default ShortcutsSettings;
