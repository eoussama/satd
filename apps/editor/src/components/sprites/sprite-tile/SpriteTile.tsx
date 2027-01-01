import type { JSX } from "react";

import type { ISpriteTileProps } from "../../../core/types/props/sprite-tile.props.type.ts";

import { inOrder } from "@satd/language";
import { ImageOff } from "lucide-react";
import { toSpriteText } from "../../../core/sprite/sprite.helper.ts";
import { getThumbnailScale } from "../../../core/sprite/thumbnail.helper.ts";
import { reveal } from "../../../core/utils/reveal.ts";
import { useThumbnail } from "../../../hooks/thumbnail.hook.ts";



/**
 * @description
 * A texture of a sprite library, as the sprite picker offers it: its picture, small, over the squares that show
 * where it is see-through, with its name and its size in pixels under it. It is a button that picks the texture,
 * and is marked and brought into view while the texture is the one the sprite names. A texture of a few pixels is shown larger than it is, pixel by pixel.
 * The picture is asked for when the tile comes near what shows of the list. A texture the game turns out
 * to have no picture for says so with a mark in its place.
 *
 * @param props - The sprite tile props
 * @returns The rendered tile
 */
function SpriteTile(props: ISpriteTileProps): JSX.Element {
  const { library, texture, selected, isStop, onPick, onHold } = props;
  const [ref, missing] = useThumbnail(library, texture.name);
  const scale = getThumbnailScale(texture);
  const size = inOrder(`${texture.width} × ${texture.height}`);

  return (
    <button
      ref={selected ? reveal : undefined}
      type="button"
      data-slot="sprite-tile"
      tabIndex={isStop ? 0 : -1}
      aria-pressed={selected}
      aria-label={`${toSpriteText(library, texture.name)} ${size}`}
      title={toSpriteText(library, texture.name)}
      className="flex min-w-0 touch-pan-y flex-col gap-1 rounded-lg border border-transparent p-1.5 text-start transition-colors hover:bg-muted focus-frame aria-pressed:border-primary aria-pressed:bg-accent"
      onPointerDown={event => onHold?.(event.nativeEvent)}
      onClick={onPick}
    >
      <span className="flex aspect-square w-full items-center justify-center overflow-hidden rounded-sm bg-checker p-1">
        {missing
          ? <ImageOff aria-hidden className="size-4 text-wire" />
          : <canvas ref={ref} aria-hidden width={1} height={1} className="max-h-full max-w-full object-contain" style={scale === 1 ? undefined : { width: texture.width * scale, imageRendering: "pixelated" }} />}
      </span>

      <span className="w-full truncate text-xs">{texture.name}</span>
      {" "}
      <span className="text-[0.6875rem] leading-3 text-muted-foreground tabular-nums">{size}</span>
    </button>
  );
}

export default SpriteTile;
