import type { ChangeEvent, JSX, KeyboardEvent } from "react";

import type { TPut } from "../../../core/types/prefab.type.ts";
import type { IPrefabBrowserProps } from "../../../core/types/props/prefab-browser.props.type.ts";
import type { IPutTileProps } from "../../../core/types/props/put-tile.props.type.ts";

import { t } from "@satd/language";
import { FileUp, Search, TriangleAlert, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { PREFAB_SEARCH } from "../../../core/consts/picker.const.ts";
import { PIECE_KINDS, PIECE_TITLES } from "../../../core/consts/piece.const.ts";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { readUsualPieces } from "../../../core/piece/usual.helper.ts";
import { importPrefabFiles } from "../../../core/prefab/import.helper.ts";
import { listPrefabs } from "../../../core/prefab/pick.helper.ts";
import { toReadingKey } from "../../../core/utils/direction.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { useCommand } from "../../../hooks/command.hook.ts";
import { usePickerStart } from "../../../hooks/picker-start.hook.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { useViewStore } from "../../../state/view.state.ts";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import PrefabPart from "../prefab-part/PrefabPart.tsx";
import PrefabTile from "../prefab-tile/PrefabTile.tsx";
import PutTile from "../put-tile/PutTile.tsx";



/**
 * @description
 * How many tiles are in a row
 */
const COLUMNS = 3;

/**
 * @description
 * Tell what stands for something the tool for prefabs puts on the canvas among all of it
 *
 * @param put - What it puts there
 * @returns The key
 */
function toKey(put: TPut): string {
  return typeof put === "string" ? `piece ${put}` : `prefab ${put.id}`;
}

/**
 * @description
 * Put what was found in the rows it shows in, for the arrow keys to go from one to the next. What is ready-made and the user's own begin a row each.
 *
 * @param parts - What was found of each
 * @returns The place among all that was found of each tile, row by row
 */
function toRows(parts: ReadonlyArray<ReadonlyArray<unknown>>): ReadonlyArray<ReadonlyArray<number>> {
  const rows: Array<Array<number>> = [];
  let place = 0;

  for (const { length } of parts) {
    for (let start = 0; start < length; start += COLUMNS) {
      rows.push(Array.from({ length: Math.min(COLUMNS, length - start) }, (_, column) => place + start + column));
    }

    place += length;
  }

  return rows;
}

/**
 * @description
 * What there is to put on the canvas with the tool for prefabs, to pick one from: what comes ready-made, and the prefabs of this browser, each with a small picture,
 * one search for the names of both, and the way to take in prefabs of others from a file. While there is no prefab it says how one is made,
 * and makes one of what is selected.
 *
 * What is picked is what the tool puts on the canvas, and a tile can be dragged there. Enter picks the first that was found.
 * A prefab the browser has and cannot read is said so, and stays where it is. It goes on with what was typed before it was loaded.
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
  const usual = useViewStore(state => readUsualPieces(state.screen));
  const make = useCommand(ECommand.MAKE_PREFAB);
  const [typed, setTyped] = useState(ahead?.text ?? "");
  const picked = value === null ? null : toKey(value);
  const [stop, setStop] = useState(picked);
  const query = typed.trim().toLowerCase();
  const listed = useMemo(() => listPrefabs(prefabs), [prefabs]);
  const ready = PIECE_KINDS.filter(kind => PIECE_TITLES[kind].toLowerCase().includes(query));
  const own = listed.filter(({ document }) => document.name.toLowerCase().includes(query));
  const found: ReadonlyArray<TPut> = [...ready, ...own];
  const current = Math.max(0, found.findIndex(put => toKey(put) === stop));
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

  usePickerStart(inputRef, ahead?.keys, true);

  /**
   * @description
   * Clear what was typed on Escape and keep the key from closing what the field is in, pick what was found first on Enter,
   * and go to the tiles with the down arrow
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
      event.currentTarget.closest("[data-slot=prefab-browser]")?.querySelector<HTMLElement>("[data-slot=put-tile][tabindex='0']")?.focus();
    }
  };

  /**
   * @description
   * Go from tile to tile with the arrow keys, up and down to the one there or to the last of a shorter row, and to the first and the last of all with Home and End
   *
   * @param event - The key press
   */
  const onTilesKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    if (!(event.target instanceof HTMLElement) || event.target.dataset.slot !== "put-tile") {
      return;
    }

    const rows = toRows([ready, own]);
    const row = rows.findIndex(places => places.includes(current));
    const column = rows[row]?.indexOf(current) ?? 0;

    /**
     * @description
     * Find the tile above or below
     *
     * @param to - The row it is in
     * @returns Its place, or the one that is left where there is no such row
     */
    const inRow = (to: number): number => rows[to]?.[Math.min(column, (rows[to]?.length ?? 1) - 1)] ?? current;
    const places: Readonly<Record<string, number>> = { ArrowLeft: current - 1, ArrowRight: current + 1, ArrowUp: inRow(row - 1), ArrowDown: inRow(row + 1), Home: 0, End: found.length - 1 };
    const next = places[toReadingKey(event.key)];

    if (next === undefined) {
      return;
    }

    event.preventDefault();

    const to = found[Math.min(found.length - 1, Math.max(0, next))];

    if (to !== undefined) {
      setStop(toKey(to));
      event.currentTarget.querySelectorAll<HTMLElement>("[data-slot=put-tile]")[found.indexOf(to)]?.focus();
    }
  };

  /**
   * @description
   * Read the props that every tile has
   *
   * @param put - What the tile is of
   * @returns The props
   */
  const toTile = (put: TPut): Pick<IPutTileProps, "isStop" | "onHold" | "onPick" | "selected"> => ({
    selected: toKey(put) === picked,
    isStop: found[current] === put,
    onPick: () => onPick(put),
    onHold: press => onHold(put, press),
  });

  return (
    <div data-slot="prefab-browser" className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex shrink-0 items-center border-b p-2">
        <Search aria-hidden className="pointer-events-none absolute start-4 size-3.5 text-muted-foreground" />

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
                  aria-label={t("prefabs.clearTheSearch")}
                  className="absolute end-2.5"
                  onClick={() => {
                    setTyped("");
                    inputRef.current?.focus();
                  }}
                />
              )}
            >
              <X className="size-3.5" />
            </TooltipTrigger>

            <TooltipContent>{t("prefabs.clearTheSearch")}</TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="flex min-h-0 flex-1 scroll-p-2 flex-col gap-2 overflow-y-auto p-2" onKeyDown={onTilesKeyDown}>
        {ready.length > 0 && (
          <PrefabPart title={t("prefabs.readyMade")}>
            <div className="grid grid-cols-3 content-start gap-1">
              {ready.map(kind => <PutTile key={kind} document={usual.get(kind)!} {...toTile(kind)} />)}
            </div>
          </PrefabPart>
        )}

        {own.length > 0 && (
          <PrefabPart title={t("prefabs.prefabBrowser.yourOwn")}>
            <div className="grid grid-cols-3 content-start gap-1">
              {own.map(prefab => <PrefabTile key={prefab.id} prefab={prefab} {...toTile(prefab)} onLeave={onLeave} />)}
            </div>
          </PrefabPart>
        )}

        {listed.length === 0 && query === "" && (
          <PrefabPart title={t("prefabs.prefabBrowser.yourOwn")}>
            <div className="flex flex-col items-start gap-2 px-1.25 pb-1 text-xs text-pretty text-muted-foreground">
              <p>{t("prefabs.aPrefabIsAGroupYouSave")}</p>

              <Button variant="outline" size="sm" disabled={!make.available} onClick={make.run}>{t("prefabs.makeAPrefabOfWhatIsSelected")}</Button>
              {!make.available && <p>{t("prefabs.selectSomethingOnTheCanvasFirst")}</p>}
            </div>
          </PrefabPart>
        )}

        {found.length === 0 && <p className="p-1.25 text-xs text-muted-foreground">{t("prefabs.noPrefabMatches")}</p>}
      </div>

      {lost.map(({ id, name }) => (
        <p key={id} className="flex shrink-0 items-start gap-2 border-t px-3 py-1.5 text-xs text-pretty">
          <TriangleAlert aria-hidden className="mt-0.5 size-3.5 shrink-0 text-warning" />
          <span>{t("prefabs.nameCannotBeReadByThisVersion", { name })}</span>
        </p>
      ))}

      <div className="flex shrink-0 items-center justify-between gap-3 border-t px-3 py-1.5 text-xs text-muted-foreground">
        <span aria-live="polite">{query === "" ? listed.length === 0 ? t("prefabs.countReadyMade", { count: ready.length }) : t("prefabs.countReadyMadeCount2OfYourOwn", { count: ready.length, count2: listed.length }) : t("prefabs.countFound", { count: found.length })}</span>

        <Button variant="outline" size="sm" onClick={() => void importPrefabFiles()}>
          <FileUp className="size-3.5" />
          {t("prefabs.prefabBrowser.import")}
        </Button>
      </div>
    </div>
  );
}

export default PrefabBrowser;
