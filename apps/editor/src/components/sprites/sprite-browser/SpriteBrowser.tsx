import type { TNullable } from "@eoussama/core";
import type { ChangeEvent, JSX, KeyboardEvent } from "react";

import type { ISpriteBrowserProps } from "../../../core/types/props/sprite-browser.props.type.ts";

import { Search, X } from "lucide-react";
import { useMemo, useRef, useState } from "react";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { findSpriteLibrary, isSpriteText, keyTextures, matchesLibrary, matchesSprite, toSpriteQuery, toSpriteText } from "../../../core/sprite/sprite.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { reveal } from "../../../core/utils/reveal.ts";
import { useLibraryListings } from "../../../hooks/library-listings.hook.ts";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import SpriteTile from "../sprite-tile/SpriteTile.tsx";



/**
 * @description
 * The sprite libraries of the user's game, to pick a texture from: a field to search with, the libraries in a list,
 * and the textures of the library that is chosen, each with its picture and its size.
 *
 * - It opens on the library the sprite names now, with its texture marked and brought into view, or on the first library.
 * - A library is read when it is first shown, and a picture when its tile comes near what shows. So opening the picker
 *   reads one library, however many the game has.
 * - What is typed is looked for in the text a sprite names a texture with, whatever its letter case:
 *   the name of a library finds all of its textures, and the name of a texture finds it in every library.
 *   Searching reads every library, one after another, and lists each that has a match as soon as it is known to.
 * - A library that could not be read says why, in the words of the game package.
 *
 * Escape clears what was typed before it closes anything.
 *
 * @param props - The sprite browser props
 * @returns The rendered browser
 */
function SpriteBrowser(props: ISpriteBrowserProps): JSX.Element {
  const { libraries, text, onPick } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState("");
  const [chosen, setChosen] = useState<TNullable<string>>(() => isMixed(text) ? null : findSpriteLibrary(text, libraries));
  const query = toSpriteQuery(typed);
  const names = useMemo(() => libraries.map(library => library.name), [libraries]);
  const first = chosen ?? names[0] ?? null;

  // Nothing searched for reads the library that shows. A search reads them all.
  const wanted = useMemo(() => query !== "" ? names : first === null ? [] : [first], [query, names, first]);
  const listings = useLibraryListings(wanted);
  const searching = wanted.some(name => !listings.has(name));
  const listed = libraries.filter(library => matchesLibrary(library.name, listings.get(library.name), query));
  const active = listed.find(library => library.name === chosen)?.name ?? listed[0]?.name ?? null;
  const listing = active === null ? undefined : listings.get(active);
  const textures = active === null ? [] : (listing?.textures ?? []).filter(texture => matchesSprite(active, texture.name, query));

  /**
   * @description
   * Clear what was typed on Escape, and keep the key from closing the dialog the field is in
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.key === "Escape" && typed !== "") {
      event.preventDefault();
      event.stopPropagation();
      setTyped("");
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div className="relative flex items-center border-b p-2">
        <Search aria-hidden className="pointer-events-none absolute left-4 size-3.5 text-muted-foreground" />

        <Input
          ref={inputRef}
          autoFocus
          type="search"
          aria-label="Search sprites"
          placeholder="Search libraries and textures"
          spellCheck={false}
          autoComplete="off"
          value={typed}
          className="px-7 [&::-webkit-search-cancel-button]:hidden"
          onChange={(event: ChangeEvent<HTMLInputElement>) => setTyped(event.target.value)}
          onKeyDown={onKeyDown}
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

      <div className="flex min-h-0 flex-1">
        <nav aria-label="Libraries" className="flex w-44 shrink-0 scroll-p-2 flex-col gap-0.5 overflow-y-auto border-r bg-panel p-2">
          {listed.map((library) => {
            const known = listings.get(library.name);
            const count = known?.textures.filter(texture => matchesSprite(library.name, texture.name, query)).length;

            return (
              <button
                key={library.name}
                ref={library.name === active ? reveal : undefined}
                type="button"
                aria-current={library.name === active ? "true" : undefined}
                className="flex h-6 shrink-0 items-center justify-between gap-2 rounded-sm px-2 text-left text-xs transition-colors outline-none hover:bg-accent focus-visible:ring-2 focus-visible:ring-ring/40 aria-[current]:bg-accent aria-[current]:text-accent-foreground"
                onClick={() => setChosen(library.name)}
              >
                <span className="truncate">{library.name}</span>
                {count !== undefined && <span className="shrink-0 text-muted-foreground tabular-nums">{count}</span>}
              </button>
            );
          })}

          {searching && query !== "" && <p role="status" className="px-2 py-1 text-xs text-muted-foreground">Searching the libraries</p>}
        </nav>

        {/* It is another list for another library, which starts at its top wherever the one before was scrolled to. */}
        <div key={active} data-slot="sprite-textures" className={cn("min-h-0 min-w-0 flex-1 scroll-p-2 overflow-y-auto p-2", textures.length > 0 && "grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] content-start gap-1")}>
          {active !== null && keyTextures(textures).map(([key, texture]) => (
            <SpriteTile
              key={`${active}:${key}`}
              library={active}
              texture={texture}
              selected={!isMixed(text) && isSpriteText(text, active, texture.name)}
              onPick={() => onPick(toSpriteText(active, texture.name))}
            />
          ))}

          {active === null && !searching && <p className="p-2 text-xs text-muted-foreground">No library and no texture matches.</p>}
          {active !== null && listing === undefined && <p role="status" className="p-2 text-xs text-muted-foreground">{`Reading ${active}`}</p>}

          {listing !== undefined && textures.length === 0 && (
            listing.problems.length > 0
              ? listing.problems.map(problem => <p key={problem.message} className="p-2 text-xs text-destructive">{problem.message}</p>)
              : <p className="p-2 text-xs text-muted-foreground">{listing.textures.length === 0 ? "This library holds no texture." : "No texture of this library matches."}</p>
          )}
        </div>
      </div>
    </div>
  );
}

export default SpriteBrowser;
