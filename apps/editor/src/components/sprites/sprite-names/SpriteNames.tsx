import type { ChangeEvent, JSX, KeyboardEvent } from "react";

import type { ISpritePickerProps } from "../../../core/types/props/sprite-picker.props.type.ts";

import { SPRITE_LIBRARIES } from "@satd/catalog";
import { Search } from "lucide-react";
import { useRef, useState } from "react";
import { SPRITE_SEARCH } from "../../../core/consts/picker.const.ts";
import { ESettingsSection } from "../../../core/enums/settings-section.enum.ts";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { isSpriteText, matchesSprite, toSpriteQuery, toSpriteText } from "../../../core/sprite/sprite.helper.ts";
import { isFieldEnter } from "../../../core/utils/keyboard.ts";
import { reveal } from "../../../core/utils/reveal.ts";
import { usePickerStart } from "../../../hooks/picker-start.hook.ts";
import { useDialogStore } from "../../../state/dialog.state.ts";
import { Button } from "../../ui/button.tsx";
import { Input } from "../../ui/input.tsx";



/**
 * @description
 * The sprites every player has, to pick one from by name while nothing is known of the user's game: a field to search with, and the textures
 * of each library under its name. The way to have them shown as pictures is over them, which is to give the editor the game's files.
 * It goes on with what was typed before it was loaded.
 * Enter picks the first texture that shows, the arrow down goes from the field to the textures, and Escape clears what was typed before it closes anything.
 *
 * @param props - The sprite picker props
 * @returns The rendered names
 */
function SpriteNames(props: ISpritePickerProps): JSX.Element {
  const { text, ahead, onPick, onHold } = props;
  const inputRef = useRef<HTMLInputElement>(null);
  const [typed, setTyped] = useState(ahead?.text ?? "");
  const query = toSpriteQuery(typed);
  const found = SPRITE_LIBRARIES
    .map(({ name, textures }) => ({ name, textures: textures.filter(texture => matchesSprite(name, texture, query)) }))
    .filter(({ textures }) => textures.length > 0);
  const [first] = found;
  const count = found.reduce((sum, { textures }) => sum + textures.length, 0);
  const isSet = (library: string, texture: string): boolean => !isMixed(text) && isSpriteText(text, library, texture);
  // The Tab key stops at the texture that is set, and at the first one where that does not show.
  const stop = found.flatMap(({ name, textures }) => textures.map(texture => [name, texture] as const)).find(([library, texture]) => isSet(library, texture)) ?? [first?.name, first?.textures[0]];

  /**
   * @description
   * Pick the texture that was found first, if any was
   */
  const pickFirst = (): void => {
    const texture = first?.textures[0];

    if (first !== undefined && texture !== undefined) {
      onPick(toSpriteText(first.name, texture));
    }
  };

  usePickerStart(inputRef, ahead, true, pickFirst);

  /**
   * @description
   * Clear what was typed on Escape, pick what was found first on Enter, and go to the textures with the arrow down
   *
   * @param event - The key press
   */
  const onFieldKeyDown = (event: KeyboardEvent<HTMLInputElement>): void => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) {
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
      event.currentTarget.closest("[data-slot=sprite-names]")?.querySelector<HTMLElement>("[data-slot=sprite-name][tabindex='0']")?.focus();
    }
  };

  /**
   * @description
   * Go from texture to texture with the arrow keys, and to the first and the last with Home and End
   *
   * @param event - The key press
   */
  const onListKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-slot=sprite-name]")];
    const index = buttons.findIndex(button => button === document.activeElement);
    const steps: Readonly<Record<string, number>> = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: buttons.length - 1 };
    const step = steps[event.key];

    if (step !== undefined && index !== -1) {
      event.preventDefault();
      buttons[Math.min(buttons.length - 1, Math.max(0, step))]?.focus();
    }
  };

  return (
    <div data-slot="sprite-names" className="flex min-h-0 flex-1 flex-col">
      <p aria-live="polite" className="sr-only">{count === 1 ? "1 texture" : `${count} textures`}</p>

      <div className="relative flex shrink-0 items-center border-b p-2">
        <Search aria-hidden className="pointer-events-none absolute left-4 size-3.5 text-muted-foreground" />

        <Input
          ref={inputRef}
          autoFocus
          type="search"
          aria-label={SPRITE_SEARCH.label}
          placeholder={SPRITE_SEARCH.placeholder}
          spellCheck={false}
          autoComplete="off"
          value={typed}
          className="pl-7"
          onChange={(event: ChangeEvent<HTMLInputElement>) => setTyped(event.target.value)}
          onKeyDown={onFieldKeyDown}
        />
      </div>

      <div className="flex shrink-0 items-center justify-between gap-3 border-b bg-panel px-3 py-1.5 text-xs text-pretty text-muted-foreground">
        <span>These are the names. Their pictures are in your game files.</span>
        <Button variant="outline" size="sm" onClick={() => useDialogStore.getState().openSettings(ESettingsSection.GAME)}>Game files</Button>
      </div>

      <div className="min-h-0 flex-1 scroll-p-2 overflow-y-auto p-2" onKeyDown={onListKeyDown}>
        {found.map(({ name, textures }) => (
          <section key={name} aria-label={name} className="flex flex-col pb-2">
            <h3 className="px-2 pb-0.5 text-xs font-medium text-muted-foreground">{name}</h3>

            {textures.map((texture) => {
              const selected = isSet(name, texture);

              return (
                <button
                  key={texture}
                  ref={selected ? reveal : undefined}
                  type="button"
                  data-slot="sprite-name"
                  tabIndex={name === stop[0] && texture === stop[1] ? 0 : -1}
                  aria-pressed={selected}
                  aria-label={toSpriteText(name, texture)}
                  className="flex h-6 shrink-0 touch-pan-y items-center rounded-sm px-2 text-left text-xs transition-colors hover:bg-muted focus-frame aria-pressed:bg-selected aria-pressed:shadow-[inset_2px_0_0_var(--primary)]"
                  onPointerDown={event => onHold?.(toSpriteText(name, texture), event.nativeEvent)}
                  onClick={() => onPick(toSpriteText(name, texture))}
                >
                  <span className="truncate">{texture}</span>
                </button>
              );
            })}
          </section>
        ))}

        {count === 0 && <p className="p-2 text-xs text-muted-foreground">No library and no texture matches.</p>}
      </div>
    </div>
  );
}

export default SpriteNames;
