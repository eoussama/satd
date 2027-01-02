import type { JSX } from "react";

import type { IPutTileProps } from "../../../core/types/props/put-tile.props.type.ts";

import { PREFAB_PICTURE_SIZE } from "../../../core/consts/prefab.const.ts";
import { getGroupPreview } from "../../../core/layers/preview.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { reveal } from "../../../core/utils/reveal.ts";
import { usePutPicture } from "../../../hooks/document-picture.hook.ts";



/**
 * @description
 * Something the tool for prefabs puts on the canvas, in its picker: a small picture of it, drawn as the editor draws it on the canvas, its name
 * and how many TextDraws it takes, which together are a button that picks it. What cannot be put there says why in place of the last.
 * A name that is too long takes a second line, or ends in dots where there is a menu beside it.
 *
 * @param props - The put tile props
 * @returns The rendered tile
 */
function PutTile(props: IPutTileProps): JSX.Element {
  const { document, problem = null, hasMenu = false, selected, isStop, onPick, onHold } = props;
  const { name, textdraws } = document;
  const canvasRef = usePutPicture(document);
  const placeable = problem === null;
  const count = problem ?? getGroupPreview(textdraws.length);

  return (
    <button
      ref={selected ? reveal : undefined}
      type="button"
      data-slot="put-tile"
      tabIndex={isStop ? 0 : -1}
      aria-pressed={selected}
      aria-label={`${name} ${count}`}
      aria-disabled={!placeable || undefined}
      title={name}
      className="flex w-full min-w-0 touch-pan-y flex-col gap-1 rounded-lg border border-transparent p-1 text-start text-[0.6875rem] transition-colors focus-frame hover:bg-muted aria-disabled:*:opacity-50 aria-disabled:hover:bg-transparent aria-pressed:border-primary aria-pressed:bg-accent"
      onPointerDown={event => placeable && onHold(event.nativeEvent)}
      onClick={() => placeable && onPick()}
    >
      <span className="flex w-full items-center justify-center overflow-hidden rounded-sm bg-ground forced-color-adjust-none">
        <canvas ref={canvasRef} aria-hidden className="shrink-0" style={PREFAB_PICTURE_SIZE} />
      </span>

      <span className={cn("leading-3.5", hasMenu ? "w-full truncate pe-6" : "-me-1 wrap-break-word")}>{name}</span>
      {" "}
      <span className="leading-3 text-muted-foreground">{count}</span>
    </button>
  );
}

export default PutTile;
