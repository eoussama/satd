import type { ChangeEvent, JSX, KeyboardEvent } from "react";

import type { IPrefabBrowserProps } from "../../../core/types/props/prefab-browser.props.type.ts";

import { Component, FileUp, Search, TriangleAlert, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { PREFAB_SEARCH } from "../../../core/consts/picker.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { importPrefabFiles } from "../../../core/prefab/import.helper.ts";
import { listPrefabs } from "../../../core/prefab/pick.helper.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { usePickerStart } from "../../../hooks/picker-start.hook.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import PrefabTile from "../prefab-tile/PrefabTile.tsx";



/**
 * @description
 * How many tiles are in a row
 */
const COLUMNS = 2;

/**
 * @description
 * The prefabs of this browser, to pick the one from that is put on the canvas: a field to search their names with, a tile for each with a small picture,
 * and the way to take in those of others from a file. While there is none it says how one is made, and makes one of what is selected.
 *
 * What is picked is what the tool puts on the canvas, and a tile can be dragged there. Enter picks the first that was found.
 * One the browser has and cannot read is said so, and stays where it is. It goes on with what was typed before it was loaded.
 *
 * @param props - The prefab browser props
 * @returns The rendered browser
 */
function PrefabBrowser(props: IPrefabBrowserProps): JSX.Element {
  const { value, ahead, onPick, onHold, onLeave } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const prefabs = usePrefabStore(state => state.prefabs);
  const unread = usePrefabStore(state => state.unread);
  const projects = useProjectStore(state => state.projects);
  const make = useCommand(ECommand.MAKE_PREFAB);
  const [typed, setTyped] = useState(ahead?.text ?? "");
  const [stop, setStop] = useState(value);
  const query = typed.trim().toLowerCase();
  const listed = useMemo(() => listPrefabs(prefabs), [prefabs]);
  const found = listed.filter(({ document }) => document.name.toLowerCase().includes(query));
  const current = Math.max(0, found.findIndex(({ id }) => id === stop));
  const lost = projects.filter(({ id }) => unread.has(id));

  /**
   * @description
   * Pick what was found first, if anything was
   */
  const pickFirst = (): void => {
    const [first] = found;

    if (first !== undefined) {
      onPick(first);
    }
  };

  usePickerStart(inputRef, ahead?.keys, prefabs.length > 0);

  /**
   * @description
   * Clear what was typed on Escape and keep the key from closing what the field is in, pick what was found first on Enter,
   * and go to the prefabs with the down arrow
   *
   * @param event - The key press
   */
  const onFieldKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing) {
      return;
    }

    if (event.key === "Escape" && typed !== "") {
      event.preventDefault();
      event.stopPropagation();
      setTyped("");
    }
    else if (isFieldEnter(event) && query !== "") {
      event.preventDefault();
      pickFirst();
    }
    else if (event.key === "ArrowDown") {
      event.preventDefault();
      event.currentTarget.closest("[data-slot=prefab-browser]")?.querySelector<HTMLElement>("[data-slot=prefab-tile][tabindex='0']")?.focus();
    }
  };

  /**
   * @description
   * Go from tile to tile with the arrow keys, and to the first and the last with Home and End
   *
   * @param event - The key press
   */
  const onGridKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const steps: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -COLUMNS, ArrowDown: COLUMNS, Home: -found.length, End: found.length };
    const step = steps[event.key];

    if (step === undefined || !(event.target instanceof HTMLElement) || event.target.dataset.slot !== "prefab-tile") {
      return;
    }

    const next = Math.min(found.length - 1, Math.max(0, current + step));

    event.preventDefault();
    setStop(found[next]?.id ?? null);
    event.currentTarget.querySelectorAll<HTMLElement>("[data-slot=prefab-tile]")[next]?.focus();
  };

  return (
    <div data-slot="prefab-browser" className="flex min-h-0 flex-1 flex-col">
      {listed.length === 0
        ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center text-xs text-pretty text-muted-foreground">
              <Component aria-hidden className="size-6 text-kind-prefab" />
              <p>A prefab is a group you save once and put again and again, on any screen of any project. Change the original, and its copies follow.</p>

              <Button data-first-focus variant="outline" size="sm" disabled={!make.available} onClick={make.run}>Make a prefab of what is selected</Button>
              {!make.available && <p>Select something on the canvas first.</p>}
            </div>
          )
        : (
            <>
              <div className="relative flex shrink-0 items-center border-b p-2">
                <Search aria-hidden className="pointer-events-none absolute left-4 size-3.5 text-muted-foreground" />

                <Input
                  ref={inputRef}
                  data-first-focus
                  type="search"
                  aria-label={PREFAB_SEARCH.label}
                  placeholder={PREFAB_SEARCH.placeholder}
                  spellCheck={false}
                  autoComplete="off"
                  value={typed}
                  className="px-7 [&::-webkit-search-cancel-button]:hidden"
                  onChange={(event: ChangeEvent<HTMLInputElement>) => setTyped(event.target.value)}
                  onKeyDown={onFieldKeyDown}
                />

                {typed !== "" && (
                  <Tooltip>
                    <TooltipTrigger
                      render={(
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          aria-label="Clear the search"
                          className="absolute right-2.5"
                          onClick={() => {
                            setTyped("");
                            inputRef.current?.focus();
                          }}
                        />
                      )}
                    >
                      <X className="size-3.5" />
                    </TooltipTrigger>

                    <TooltipContent>Clear the search</TooltipContent>
                  </Tooltip>
                )}
              </div>

              <div className="min-h-0 flex-1 scroll-p-2 overflow-y-auto p-2">
                <div role="group" aria-label="Prefabs" className="grid grid-cols-2 content-start gap-1" onKeyDown={onGridKeyDown}>
                  {found.map((prefab, index) => (
                    <PrefabTile
                      key={prefab.id}
                      prefab={prefab}
                      selected={prefab.id === value}
                      isStop={index === current}
                      onPick={() => onPick(prefab)}
                      onHold={press => onHold(prefab, press)}
                      onLeave={onLeave}
                    />
                  ))}
                </div>

                {found.length === 0 && <p className="p-2 text-xs text-muted-foreground">No prefab matches.</p>}
              </div>
            </>
          )}

      {lost.map(({ id, name }) => (
        <p key={id} className="flex shrink-0 items-start gap-2 border-t px-3 py-1.5 text-xs text-pretty">
          <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0 text-warning" />
          <span>{`${name} cannot be read by this version of SATD. It is kept as it is.`}</span>
        </p>
      ))}

      <div className="flex shrink-0 items-center justify-between gap-3 border-t px-3 py-1.5 text-xs text-muted-foreground">
        <span aria-live="polite">{`${found.length} ${found.length === 1 ? "prefab" : "prefabs"}`}</span>

        <Button variant="outline" size="sm" onClick={() => void importPrefabFiles()}>
          <FileUp className="size-3.5" />
          Import
        </Button>
      </div>
    </div>
  );
}

export default PrefabBrowser;
