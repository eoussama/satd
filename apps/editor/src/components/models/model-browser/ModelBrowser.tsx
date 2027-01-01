import type { TNullable } from "@eoussama/core";
import type { ChangeEvent, JSX, KeyboardEvent } from "react";

import type { IModelBrowserProps } from "../../../core/types/props/model-browser.props.type.ts";

import { formatWhole, t } from "@satd/language";
import { Boxes, Search, X } from "lucide-react";
import { useDeferredValue, useEffect, useMemo, useRef, useState } from "react";
import { NUMBER_FIELDS } from "../../../core/consts/number-fields.const.ts";
import { MODEL_SEARCH } from "../../../core/consts/picker.const.ts";
import { toCustomModels } from "../../../core/custom/entry.helper.ts";
import { EArchiveReach } from "../../../core/enums/archive-reach.enum.ts";
import { requestModelNames } from "../../../core/model/name.helper.ts";
import { buildShelves, findShelf, searchShelves } from "../../../core/model/shelf.helper.ts";
import { toModelNumber } from "../../../core/preview/command.helper.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { reveal } from "../../../core/utils/reveal.ts";
import { usePickerStart } from "../../../hooks/picker-start.hook.ts";
import { useCustomStore } from "../../../state/custom.state.ts";
import { useGameStore } from "../../../state/game.state.ts";
import { useModelStore } from "../../../state/model.state.ts";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import FolderButton from "../folder-button/FolderButton.tsx";
import ModelGrid from "../model-grid/ModelGrid.tsx";



/**
 * @description
 * Write how many models there are, with a comma after the thousands
 *
 * @param count - The number of models
 * @returns The number as text, such as "14,017"
 */
function formatCount(count: number): string {
  return formatWhole(count);
}

/**
 * @description
 * Read a model number from what is searched for
 *
 * @param query - What is searched for
 * @returns The number, or null when it is no whole number or one no TextDraw can hold
 */
function readNumber(query: string): TNullable<number> {
  const { min, max } = NUMBER_FIELDS.model;
  const number = /^-?\d+$/.test(query) ? Number(query) : null;

  return number !== null && number >= min && number <= max ? number : null;
}

/**
 * @description
 * The models a preview can show, to pick one from: a field to search with, the shelves in a list, and the models
 * of the shelf that is chosen.
 *
 * - It opens on the shelf of the model that is set, with the model in view.
 * - What is typed is looked for in the numbers and the names of all models, and is shown on the shelf with all of them.
 *   The other shelves say how many of theirs were found, and narrow it down. Enter picks the first one.
 * - A number no shelf has can be picked by itself: the game may have a model there that nothing names.
 * - Everything the user's game has beside what people have names for is on a shelf of its own once the game was asked for it.
 * - The custom models of the project have a shelf of their own, and a button leads to where they are added.
 * - While the archives of the game are out of reach it is said why a model has no picture, with the way to bring them back.
 * - It goes on with what was typed before it was loaded, and with the arrow keys and Enter that came as well.
 * - Those keys wait for what was typed to be looked for, however soon after it they come and however many they are.
 * - Beside the toolbox, in a window too low for the shelves and the models under one another, it scrolls.
 *
 * Escape clears what was typed before it closes anything.
 *
 * @param props - The model browser props
 * @returns The rendered browser
 */
function ModelBrowser(props: IModelBrowserProps): JSX.Element {
  const { value, shelves: only, ahead, onPick, onHold, onCustoms } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const names = useModelStore(state => state.names);
  const reach = useGameStore(state => state.game?.archives ?? null);
  const customs = useCustomStore(state => state.customs);
  const shelves = useMemo(() => buildShelves(names, toCustomModels(customs), only), [names, customs, only]);
  const [typed, setTyped] = useState(ahead?.text ?? "");
  const [chosen, setChosen] = useState<TNullable<string>>(() => isMixed(value) ? null : findShelf(shelves, toModelNumber(value)));
  const [narrowed, setNarrowed] = useState<TNullable<string>>(null);
  // A search goes through some seventeen thousand models. The letters show first, and what they find a moment later.
  const query = useDeferredValue(typed.trim());
  const isFound = typed.trim() === query;
  const found = useMemo(() => searchShelves(shelves, query), [shelves, query]);
  const wanted = query === "" ? chosen : narrowed;
  const active = found.find(shelf => shelf.id === wanted) ?? found[0];
  const number = readNumber(query);

  useEffect(requestModelNames, []);

  /**
   * @description
   * Pick what was found first, if anything was. A whole number is the model it names, before every other model whose number only starts with it.
   */
  const pickFirst = (): void => {
    const first = active?.models.find(model => model.id === number)?.id ?? active?.models[0]?.id ?? number;

    if (first !== null) {
      onPick(first);
    }
  };

  const { hold, forget } = usePickerStart(inputRef, ahead?.keys, isFound);

  /**
   * @description
   * Take what is typed. Another search starts on the shelf with all models, and what a key was to do with the one before is not done.
   *
   * @param text - What the field holds
   */
  const search = (text: string): void => {
    forget();
    setTyped(text);

    if (text.trim() === "") {
      setNarrowed(null);
    }
  };

  /**
   * @description
   * Clear what was typed on Escape and keep the key from closing the dialog the field is in, pick what was found first on Enter,
   * and go to the models with the down arrow, both as soon as all that was typed was looked for
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || hold(event, !isFound)) {
      return;
    }

    if (event.key === "Escape" && typed !== "") {
      event.preventDefault();
      event.stopPropagation();
      search("");
    }
    else if (isFieldEnter(event) && typed.trim() !== "") {
      event.preventDefault();
      pickFirst();
    }
    else if (event.key === "ArrowDown") {
      event.preventDefault();
      event.currentTarget.closest("[data-slot=model-browser]")?.querySelector<HTMLElement>("[data-slot=model-tile][tabindex='0']")?.focus();
    }
  };

  return (
    <div data-slot="model-browser" className="@container flex min-h-0 flex-1 flex-col in-data-[slot=tool-picker]:overflow-y-auto">
      <div className="relative flex items-center border-b p-2">
        <Search aria-hidden className="pointer-events-none absolute left-4 size-3.5 text-muted-foreground" />

        <Input
          ref={inputRef}
          data-first-focus
          type="search"
          aria-label={MODEL_SEARCH.label}
          placeholder={MODEL_SEARCH.placeholder}
          spellCheck={false}
          autoComplete="off"
          value={typed}
          className="px-7 [&::-webkit-search-cancel-button]:hidden"
          onChange={(event: ChangeEvent<HTMLInputElement>) => search(event.target.value)}
          onKeyDown={onKeyDown}
        />

        {typed !== "" && (
          <Tooltip>
            <TooltipTrigger
              render={(
                <Button
                  variant="ghost"
                  size="icon-sm"
                  aria-label={t("models.clearTheSearch")}
                  className="absolute right-2.5"
                  onClick={() => {
                    search("");
                    inputRef.current?.focus();
                  }}
                />
              )}
            >
              <X className="size-3.5" />
            </TooltipTrigger>

            <TooltipContent>{t("models.clearTheSearch")}</TooltipContent>
          </Tooltip>
        )}
      </div>

      {(reach === EArchiveReach.AWAY || reach === EArchiveReach.UNREAD) && (
        <div role="status" className="flex shrink-0 items-center justify-between gap-3 border-b bg-panel px-3 py-1.5 text-xs text-pretty text-muted-foreground">
          <span>
            {reach === EArchiveReach.UNREAD
              ? t("models.yourFolderWasReadBeforeTheEditor")
              : t("models.yourGameFolderIsOutOfReach")}
          </span>

          <FolderButton />
        </div>
      )}

      <div className="flex min-h-0 flex-1 in-data-[slot=tool-picker]:min-h-72 @max-[37rem]:flex-col max-sm:in-data-[slot=dialog-content]:h-96 max-sm:in-data-[slot=dialog-content]:flex-none">
        <div className="flex w-44 shrink-0 flex-col border-r bg-panel @max-[37rem]:h-36 @max-[37rem]:w-full @max-[37rem]:border-r-0 @max-[37rem]:border-b">
          <nav aria-label={t("models.kindsOfModel")} className="flex min-h-0 flex-1 scroll-p-2 flex-col gap-0.5 overflow-y-auto p-2">
            {found.map(shelf => (
              <button
                key={shelf.id}
                ref={shelf.id === active?.id ? reveal : undefined}
                type="button"
                tabIndex={0}
                aria-current={shelf.id === active?.id ? "true" : undefined}
                className={cn(
                  "flex h-6 shrink-0 items-center justify-between gap-2 rounded-sm px-2 text-left text-xs transition-colors hover:bg-muted focus-frame aria-[current]:bg-selected aria-[current]:hover:bg-accent",
                  shelf.isPart && "pl-5",
                )}
                onClick={() => (query === "" ? setChosen : setNarrowed)(shelf.id)}
              >
                <span className="truncate">{shelf.title}</span>
                <span className="shrink-0 text-muted-foreground tabular-nums">{formatCount(shelf.models.length)}</span>
              </button>
            ))}
          </nav>

          {onCustoms !== undefined && (
            <div className="shrink-0 border-t p-2">
              <Button variant="outline" size="sm" className="w-full" onClick={onCustoms}>
                <Boxes className="size-3.5" />
                {t("models.modelBrowser.customModels")}
              </Button>
            </div>
          )}
        </div>

        {active === undefined
          ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 p-4 text-center text-xs text-muted-foreground">
                <p>{number === null ? t("models.noModelMatches") : t("models.nothingNamesModelNumber", { number })}</p>
                {number !== null && <Button variant="outline" size="sm" onClick={() => onPick(number)}>{t("models.useNumberAllTheSame", { number })}</Button>}
              </div>
            )
          : <ModelGrid key={active.id} title={active.title} models={active.models} value={value} onPick={onPick} onHold={onHold} />}
      </div>

      <p className="flex h-7 shrink-0 items-center justify-between gap-3 border-t px-3 text-[0.6875rem] text-muted-foreground">
        <span aria-live="polite">{active === undefined ? <span className="sr-only">{t("models.noModelMatches2")}</span> : `${active.title}: ${formatCount(active.models.length)}`}</span>
        <span>{t("models.anyOtherNumberCanBeTyped")}</span>
      </p>
    </div>
  );
}

export default ModelBrowser;
