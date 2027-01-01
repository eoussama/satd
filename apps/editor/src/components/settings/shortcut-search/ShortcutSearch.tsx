import type { JSX, KeyboardEvent } from "react";

import type { IShortcutSearchProps } from "../../../core/types/props/shortcut-search.props.type.ts";

import { formatShortcut } from "@satd/keymap";
import { t } from "@satd/language";
import { Keyboard, Search, X } from "lucide-react";
import { useRef, useState } from "react";
import { ERecording } from "../../../core/enums/recording.enum.ts";
import { readRecording } from "../../../core/shortcuts/record.helper.ts";
import { getPlatform } from "../../../core/utils/platform.ts";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The field the list of shortcuts is searched from, two ways. As it comes, what is typed in it is looked for
 * in what the commands are called. With the button at its end pressed, it takes a shortcut in place of letters:
 * the next one pressed in the field is shown in it, and the commands that have it are looked for.
 * Escape clears what is searched for, a name that was typed or a shortcut that was pressed,
 * and goes back to typing when no shortcut is.
 * A button clears whatever is searched for. Going from one way to the other starts the search anew.
 *
 * @param props - The shortcut search props
 * @returns The rendered field
 */
function ShortcutSearch(props: IShortcutSearchProps): JSX.Element {
  const { query, onChange } = props;
  const [pressing, setPressing] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const searched = query.text !== "" || query.shortcut !== null;

  /**
   * @description
   * Go from typing a name to pressing a shortcut, or back, with nothing searched for, and give the field the focus
   */
  const onToggle = (): void => {
    setPressing(!pressing);
    onChange({ text: "", shortcut: null });
    inputRef.current?.focus();
  };

  /**
   * @description
   * Take the shortcut pressed in the field as what is searched for, while shortcuts are pressed in it,
   * and clear a name that was typed on Escape
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (!pressing) {
      // Escape clears a name that was typed, and goes no further: the dialog the field is in stays open.
      if (event.key === "Escape" && query.text !== "") {
        event.preventDefault();
        event.stopPropagation();
        onChange({ text: "", shortcut: null });
      }

      return;
    }

    const { step, shortcut } = readRecording(event, getPlatform());

    if (step === ERecording.LEAVE) {
      return;
    }

    event.preventDefault();
    event.stopPropagation();

    if (shortcut !== null) {
      onChange({ text: "", shortcut });
    }
    else if (step === ERecording.CANCEL && query.shortcut !== null) {
      onChange({ text: "", shortcut: null });
    }
    else if (step === ERecording.CANCEL) {
      setPressing(false);
    }
  };

  return (
    <div role="search" className="relative flex min-w-0 flex-1 items-center">
      <Search className="pointer-events-none absolute left-2 size-3.5 text-muted-foreground" />

      <Input
        ref={inputRef}
        aria-label={pressing ? t("settings.searchByShortcut") : t("settings.shortcutSearch.searchCommands")}
        placeholder={pressing ? t("settings.pressAShortcut") : t("settings.shortcutSearch.searchCommands")}
        spellCheck={false}
        autoComplete="off"
        readOnly={pressing}
        data-pressing={pressing ? "" : undefined}
        value={pressing ? (query.shortcut === null ? "" : formatShortcut(query.shortcut, getPlatform())) : query.text}
        className="pr-14 pl-7 data-pressing:cursor-default"
        onChange={event => onChange({ text: event.target.value, shortcut: null })}
        onKeyDown={onKeyDown}
      />

      <div className="absolute right-0.5 flex items-center gap-px">
        {searched && (
          <Tooltip>
            <TooltipTrigger
              render={(
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("settings.clearTheSearch")}
                  onClick={() => {
                    onChange({ text: "", shortcut: null });
                    inputRef.current?.focus();
                  }}
                />
              )}
            >
              <X className="size-3.5" />
            </TooltipTrigger>

            <TooltipContent>{t("settings.clearTheSearch")}</TooltipContent>
          </Tooltip>
        )}

        <Tooltip>
          <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("settings.searchByPressingAShortcut")} aria-pressed={pressing} className="aria-pressed:bg-accent" onClick={onToggle} />}>
            <Keyboard className="size-3.5" />
          </TooltipTrigger>

          <TooltipContent>{t("settings.searchByPressingAShortcut")}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}

export default ShortcutSearch;
