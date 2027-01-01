import type { TNullable } from "@eoussama/core";
import type { ChangeEvent, JSX, KeyboardEvent } from "react";

import type { ISpriteBrowserProps } from "../../../core/types/props/sprite-browser.props.type.ts";
import type { ISpriteShelf } from "../../../core/types/sprite.type.ts";

import { t } from "@satd/language";
import { Search, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { SPRITE_SEARCH } from "../../../core/consts/picker.const.ts";
import { EArchiveReach } from "../../../core/enums/archive-reach.enum.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { findSpriteShelf, listSprites, WEAPON_SHELF } from "../../../core/sprite/shelf.helper.ts";
import { toSpriteQuery, toSpriteText } from "../../../core/sprite/sprite.helper.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { reveal } from "../../../core/utils/reveal.ts";
import { useLibraryListings } from "../../../hooks/library-listings.hook.ts";
import { usePickerStart } from "../../../hooks/picker-start.hook.ts";
import { useGameStore } from "../../../state/game.state.ts";
import FolderButton from "../../models/folder-button/FolderButton.tsx";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import SpriteGrid from "../sprite-grid/SpriteGrid.tsx";



/**
 * @description
 * The sprite libraries of the user's game, to pick a texture from: a field to search with, the libraries in a list,
 * and the textures of the library that is chosen, each with its picture and its size.
 *
 * - The dictionaries of the custom models of the project are among the libraries, and the weapon icons are listed as one.
 *   Those are in the archives of the game. While they are out of reach it is said, with the way to bring them back.
 * - It opens on the library the sprite names now, with its texture marked and brought into view, or on the first library.
 * - A library is read when it is first shown, and a picture when its tile comes near what shows. So opening the picker
 *   reads one library, however many the game has.
 * - What is typed is looked for in the text a sprite names a texture with, whatever its letter case:
 *   the name of a library finds all of its textures, and the name of a texture finds it in every library.
 *   Searching reads every library, one after another, and lists each that has a match as soon as it is known to.
 *   Enter picks the first texture that shows.
 * - It goes on with what was typed before it was loaded. The arrow keys and Enter that came with it wait for all libraries to be read,
 *   and so do those that are pressed while no texture was found yet.
 * - Beside the toolbox, in a window too low for the libraries and the textures under one another, it scrolls.
 * - A library that could not be read says why, in the words of the game package.
 * - A screen reader is told how many textures there are of the library that shows, or that none matches, once it is known.
 *
 * Escape clears what was typed before it closes anything, and the arrow down goes from the field to the textures.
 *
 * @param props - The sprite browser props
 * @returns The rendered browser
 */
function SpriteBrowser(props: ISpriteBrowserProps): JSX.Element {
  const { shelves, text, ahead, onPick, onHold } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState(ahead?.text ?? "");
  const [chosen, setChosen] = useState<TNullable<string>>(() => isMixed(text) ? null : findSpriteShelf(text, shelves));
  const reach = useGameStore(state => state.game?.archives ?? null);
  const query = toSpriteQuery(typed);

  // The weapon icons are in many files, and are not what a sprite is opened for without being chosen.
  const first = shelves.find(shelf => shelf.id === chosen) ?? shelves.find(shelf => shelf !== WEAPON_SHELF) ?? shelves[0];

  // Nothing searched for reads the shelf that shows. A search reads them all.
  const wanted = useMemo(() => query !== "" ? shelves.flatMap(shelf => shelf.libraries) : first?.libraries ?? [], [query, shelves, first]);
  const listings = useLibraryListings(wanted);
  const isKnown = (shelf: ISpriteShelf): boolean => shelf.libraries.every(library => listings.has(library));
  const searching = wanted.some(name => !listings.has(name));
  const listed = shelves.map(shelf => [shelf, listSprites(shelf, listings, query)] as const).filter(([shelf, found]) => query === "" || found.length > 0 || shelf.title.toLowerCase().includes(query));
  const [active, sprites] = listed.find(([shelf]) => shelf.id === (query === "" ? first?.id : chosen)) ?? listed[0] ?? [null, []];
  const problems = active === null || active === WEAPON_SHELF ? [] : active.libraries.flatMap(library => listings.get(library)?.problems ?? []);
  const count = t("common.textures", { count: sprites.length });
  const isAway = active === WEAPON_SHELF && (reach === EArchiveReach.AWAY || reach === EArchiveReach.UNREAD);

  /**
   * @description
   * Pick the texture that was found first, if any was
   */
  const pickFirst = (): void => {
    const [found] = sprites;

    if (found !== undefined) {
      onPick(toSpriteText(found[0], found[1].name));
    }
  };

  const { hold, forget } = usePickerStart(inputRef, ahead?.keys, !searching);

  /**
   * @description
   * Take what is typed. What the keys that wait for the libraries were pressed for was something else.
   *
   * @param next - What the field holds
   */
  const search = (next: string): void => {
    setTyped(next);
    forget();
  };

  /**
   * @description
   * Clear what was typed on Escape, and keep the key from closing the dialog the field is in. Pick what was found first on Enter,
   * and go to the textures with the down arrow, both once there is one.
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229 || hold(event, searching && sprites.length === 0)) {
      return;
    }

    if (event.key === "Escape" && typed !== "") {
      event.preventDefault();
      event.stopPropagation();
      search("");
    }
    else if (isFieldEnter(event) && query !== "") {
      event.preventDefault();
      pickFirst();
    }
    else if (event.key === "ArrowDown") {
      event.preventDefault();
      event.currentTarget.closest("[data-slot=sprite-browser]")?.querySelector<HTMLElement>("[data-slot=sprite-tile][tabindex='0']")?.focus();
    }
  };

  return (
    <div data-slot="sprite-browser" className="@container flex min-h-0 flex-1 flex-col in-data-[slot=tool-picker]:overflow-y-auto">
      <p aria-live="polite" className="sr-only">{!searching && (active === null ? t("sprites.noLibraryAndNoTextureMatches") : `${active.title}: ${count}`)}</p>

      <div className="relative flex items-center border-b p-2">
        <Search aria-hidden className="pointer-events-none absolute left-4 size-3.5 text-muted-foreground" />

        <Input
          ref={inputRef}
          data-first-focus
          type="search"
          aria-label={SPRITE_SEARCH.label}
          placeholder={SPRITE_SEARCH.placeholder}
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
                  aria-label={t("sprites.clearTheSearch")}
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

            <TooltipContent>{t("sprites.clearTheSearch")}</TooltipContent>
          </Tooltip>
        )}
      </div>

      <div className="flex min-h-0 flex-1 in-data-[slot=tool-picker]:min-h-72 @max-[37rem]:flex-col max-sm:in-data-[slot=dialog-content]:h-96 max-sm:in-data-[slot=dialog-content]:flex-none">
        <nav aria-label={t("sprites.spriteBrowser.libraries")} className="flex w-44 shrink-0 scroll-p-2 flex-col gap-0.5 overflow-y-auto border-r bg-panel p-2 @max-[37rem]:h-28 @max-[37rem]:w-full @max-[37rem]:border-r-0 @max-[37rem]:border-b">
          {listed.map(([shelf, found]) => (
            <button
              key={shelf.id}
              ref={shelf === active ? reveal : undefined}
              type="button"
              tabIndex={0}
              aria-current={shelf === active ? "true" : undefined}
              className="flex h-6 shrink-0 items-center justify-between gap-2 rounded-sm px-2 text-left text-xs transition-colors hover:bg-muted focus-frame aria-[current]:bg-selected aria-[current]:hover:bg-accent"
              onClick={() => setChosen(shelf.id)}
            >
              <span className="truncate">{shelf.title}</span>
              {isKnown(shelf) && <span className="shrink-0 text-muted-foreground tabular-nums">{found.length}</span>}
            </button>
          ))}

          {searching && query !== "" && <p role="status" className="px-2 py-1 text-xs text-muted-foreground">{t("sprites.searchingTheLibraries")}</p>}
        </nav>

        {/* It is another list for another shelf, which starts at its top wherever the one before was scrolled to. */}
        <div key={active?.id} data-slot="sprite-textures" className="min-h-0 min-w-0 flex-1 scroll-p-2 overflow-y-auto p-2">
          {isAway && (
            <div className="flex items-center justify-between gap-3 p-2 text-xs text-pretty text-muted-foreground">
              <span>{reach === EArchiveReach.UNREAD ? t("sprites.yourFolderWasReadBeforeTheEditor") : t("sprites.theWeaponIconsAreInTheArchives")}</span>
              <FolderButton className="shrink-0" />
            </div>
          )}

          {active !== null && sprites.length > 0 && <SpriteGrid title={active.title} sprites={sprites} text={text} onPick={onPick} onHold={onHold} />}

          {active === null && !searching && <p className="p-2 text-xs text-muted-foreground">{t("sprites.noLibraryAndNoTextureMatches2")}</p>}
          {active !== null && !isKnown(active) && <p role="status" className="p-2 text-xs text-muted-foreground">{t("common.readingName", { name: active.title })}</p>}
          {problems.map(problem => <p key={problem.message} className="p-2 text-xs text-destructive">{problem.message}</p>)}

          {active !== null && isKnown(active) && sprites.length === 0 && problems.length === 0 && !isAway && (
            <p className="p-2 text-xs text-muted-foreground">
              {query !== "" && !active.title.toLowerCase().includes(query)
                ? t("sprites.noTextureOfThisLibraryMatches")
                : active === WEAPON_SHELF ? t("sprites.yourGameFolderHasNoArchiveWith") : t("sprites.thisLibraryHoldsNoTexture")}
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

export default SpriteBrowser;
