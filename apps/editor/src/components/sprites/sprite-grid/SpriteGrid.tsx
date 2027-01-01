import type { JSX, KeyboardEvent } from "react";

import type { ISpriteGridProps } from "../../../core/types/props/sprite-grid.props.type.ts";

import { useState } from "react";
import { isMixed } from "../../../core/properties/mixed.helper.ts";
import { isSpriteText, keySprites, toSpriteText } from "../../../core/sprite/sprite.helper.ts";
import { toReadingKey } from "../../../core/utils/direction.ts";
import SpriteTile from "../sprite-tile/SpriteTile.tsx";



/**
 * @description
 * The textures of a library in the sprite picker, as tiles, as many to a row as there is room for.
 * It is one stop of the Tab key, at the texture that is set or the first, and the arrow keys go from tile to tile.
 *
 * @param props - The sprite grid props
 * @returns The rendered grid
 */
function SpriteGrid(props: ISpriteGridProps): JSX.Element {
  const { title, sprites, text, onPick, onHold } = props;
  const tiles = keySprites(sprites).map(([key, library, texture]) => ({ key, library, texture, selected: !isMixed(text) && isSpriteText(text, library, texture.name) }));
  const [stop, setStop] = useState<string | null>(null);
  const current = Math.max(0, tiles.findIndex(({ key, selected }) => stop === null ? selected : key === stop));

  /**
   * @description
   * Go from tile to tile with the arrow keys, and to the first and the last with Home and End
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const buttons = [...event.currentTarget.querySelectorAll<HTMLElement>("[data-slot=sprite-tile]")];
    const below = buttons.findIndex(button => button.offsetTop !== buttons[0]?.offsetTop);
    const columns = below === -1 ? buttons.length : below;
    const steps: Readonly<Record<string, number>> = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -columns, ArrowDown: columns, Home: -buttons.length, End: buttons.length };
    const step = steps[toReadingKey(event.key)];

    if (step === undefined) {
      return;
    }

    const next = Math.min(buttons.length - 1, Math.max(0, current + step));

    event.preventDefault();
    setStop(tiles[next]?.key ?? null);
    buttons[next]?.focus();
  };

  return (
    <div role="group" aria-label={title} data-slot="sprite-grid" className="grid grid-cols-[repeat(auto-fill,minmax(5.5rem,1fr))] content-start gap-1" onKeyDown={onKeyDown}>
      {tiles.map(({ key, library, texture, selected }, index) => (
        <SpriteTile key={key} library={library} texture={texture} selected={selected} isStop={index === current} onPick={() => onPick(toSpriteText(library, texture.name))} onHold={onHold === undefined ? undefined : press => onHold(toSpriteText(library, texture.name), press)} />
      ))}
    </div>
  );
}

export default SpriteGrid;
