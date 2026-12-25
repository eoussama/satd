import type { JSX } from "react";

import type { IShortcutQuery } from "../../../core/types/shortcut.type.ts";

import { RotateCcw } from "lucide-react";
import { useMemo, useState } from "react";
import { COMMANDS } from "../../../core/consts/commands.const.ts";
import { RESET_SHORTCUTS_QUESTION } from "../../../core/consts/question.const.ts";
import { askFirst } from "../../../core/dialog/question.helper.ts";
import { EAnswer } from "../../../core/enums/answer.enum.ts";
import { EConfirmation } from "../../../core/enums/confirmation.enum.ts";
import { filterShortcutGroups, toShortcutGroups } from "../../../core/shortcuts/rows.helper.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { useKeymap } from "../../../hooks/keymap.hook.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ShortcutRow from "../shortcut-row/ShortcutRow.tsx";
import ShortcutSearch from "../shortcut-search/ShortcutSearch.tsx";



/**
 * @description
 * The shortcuts section of the settings: every command of the editor under the name of its group, with its shortcuts.
 * Over the list are the field that searches it, by name or by pressing a shortcut, and the button that gives every command
 * back the shortcuts it started with, which asks first unless the settings say not to. The list scrolls under them.
 * Each change is in force at once, here and everywhere a shortcut is shown.
 *
 * @returns The rendered section
 */
function ShortcutsSettings(): JSX.Element {
  const overrides = useSettingsStore(state => state.settings.shortcuts);
  const keymap = useKeymap();
  const [query, setQuery] = useState<IShortcutQuery>({ text: "", shortcut: null });
  const groups = useMemo(() => toShortcutGroups(COMMANDS, keymap, overrides, getPlatform()), [keymap, overrides]);
  const found = filterShortcutGroups(groups, query);

  /**
   * @description
   * Give every command back the shortcuts it started with, once the user has agreed to it
   *
   * @returns A promise that settles once the question is answered
   */
  const onReset = async (): Promise<void> => {
    if (await askFirst(EConfirmation.RESET_SETTINGS, RESET_SHORTCUTS_QUESTION) === EAnswer.CONFIRM) {
      useSettingsStore.getState().setShortcuts({});
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="flex shrink-0 items-center gap-2 border-b px-4 py-3">
        <ShortcutSearch query={query} onChange={setQuery} />

        <Tooltip>
          <TooltipTrigger render={<Button variant="outline" disabled={Object.keys(overrides).length === 0} focusableWhenDisabled onClick={() => void onReset()} />}>
            <RotateCcw className="size-3.5" />
            Reset all
          </TooltipTrigger>

          <TooltipContent>Give every command back its default shortcuts</TooltipContent>
        </Tooltip>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto px-2 py-2">
        {found.map(group => (
          <section key={group.group} aria-label={group.title} className="pb-2">
            <h3 className="flex h-7 items-center px-2 text-xs font-semibold text-muted-foreground">{group.title}</h3>

            <ul className="flex flex-col">
              {group.rows.map(row => <ShortcutRow key={row.command} row={row} />)}
            </ul>
          </section>
        ))}

        {found.length === 0 && <p role="status" className="px-2 py-6 text-center text-muted-foreground">No command found</p>}
      </div>
    </div>
  );
}

export default ShortcutsSettings;
