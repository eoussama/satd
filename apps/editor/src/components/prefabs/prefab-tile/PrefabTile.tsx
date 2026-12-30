import type { JSX } from "react";

import type { IPrefabTileProps } from "../../../core/types/props/prefab-tile.props.type.ts";

import { ClipboardCopy, Component, Ellipsis, FileDown, PencilLine, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { PREFAB_PICTURE_SIZE } from "../../../core/consts/prefab.const.ts";
import { getGroupPreview } from "../../../core/layers/preview.helper.ts";
import { editPrefab } from "../../../core/prefab/copies.helper.ts";
import { copyPrefab, savePrefab } from "../../../core/prefab/file.helper.ts";
import { removePrefab } from "../../../core/prefab/manage.helper.ts";
import { explainUnplaceable, isPlaceable } from "../../../core/prefab/own.helper.ts";
import { cn } from "../../../core/utils/cn.ts";
import { reveal } from "../../../core/utils/reveal.ts";
import { usePrefabPicture } from "../../../hooks/prefab-picture.hook.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import PrefabName from "../prefab-name/PrefabName.tsx";



/**
 * @description
 * A prefab in the picker: a small picture of it, drawn as the editor draws it on the canvas, its name and how much is in it, which together are a button that picks it,
 * unless it is the prefab that is being edited or holds that, which cannot be put there,
 * and beside them a menu with what is done with the prefab itself: open the original, rename it, share it as a file or as text, and delete it.
 *
 * @param props - The prefab tile props
 * @returns The rendered tile
 */
function PrefabTile(props: IPrefabTileProps): JSX.Element {
  const { prefab, selected, isStop, onPick, onHold, onLeave } = props;
  const { id, document: { name, textdraws } } = prefab;
  const canvasRef = usePrefabPicture(prefab);
  const menuRef = useRef<HTMLButtonElement>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const problem = useProjectStore(() => explainUnplaceable(id));
  const placeable = problem === null;
  const count = problem ?? getGroupPreview(textdraws.length);

  /**
   * @description
   * Open the prefab on its own tab, and have the picker give way to it
   *
   * @returns A promise that settles once it shows, or does not
   */
  const edit = async (): Promise<void> => {
    if (await editPrefab(id)) {
      onLeave();
    }
  };

  return (
    <div data-slot="prefab-item" className="group/item relative flex min-w-0 flex-col rounded-lg border border-transparent has-[[data-slot=prefab-tile][aria-pressed=true]]:border-primary has-[[data-slot=prefab-tile][aria-pressed=true]]:bg-accent">
      <button
        ref={selected ? reveal : undefined}
        type="button"
        data-slot="prefab-tile"
        tabIndex={isStop ? 0 : -1}
        aria-pressed={selected}
        aria-label={`${name} ${count}`}
        aria-disabled={!placeable || undefined}
        title={name}
        className="flex min-w-0 touch-pan-y flex-col gap-1 rounded-lg p-1.5 text-left transition-colors focus-frame hover:bg-muted aria-disabled:*:opacity-50 aria-disabled:hover:bg-transparent"
        onPointerDown={event => placeable && onHold(event.nativeEvent)}
        onClick={() => placeable && onPick()}
      >
        <span className="flex w-full items-center justify-center overflow-hidden rounded-sm bg-checker">
          <canvas ref={canvasRef} aria-hidden style={{ ...PREFAB_PICTURE_SIZE, maxWidth: "100%" }} />
        </span>

        <span className="w-full truncate pr-6 text-xs">{name}</span>
        {" "}
        <span className="text-[0.6875rem] leading-3 text-muted-foreground">{count}</span>
      </button>

      {isRenaming && (
        <div className="absolute inset-x-1 bottom-5 z-10">
          <PrefabName
            id={id}
            name={name}
            onClose={(isLeft) => {
              setIsRenaming(false);

              // The button is out of sight until the field is gone, and takes no focus before that.
              if (!isLeft) {
                queueMicrotask(() => menuRef.current?.focus());
              }
            }}
          />
        </div>
      )}

      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger render={<DropdownMenuTrigger ref={menuRef} render={<Button variant="ghost" size="icon-sm" aria-label={`More of ${name}`} className={cn("absolute right-1 bottom-2.5 text-muted-foreground", isRenaming && "invisible")} />} />}>
            <Ellipsis className="size-3.5" />
          </TooltipTrigger>

          <TooltipContent>{`More of ${name}`}</TooltipContent>
        </Tooltip>

        <DropdownMenuContent align="end" className="min-w-48" finalFocus={() => !isRenaming}>
          <DropdownMenuItem onClick={() => void edit()}>
            <Component />
            Edit the original
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => setIsRenaming(true)}>
            <PencilLine />
            Rename
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => void savePrefab(prefab)}>
            <FileDown />
            Save to a file
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => void copyPrefab(prefab)}>
            <ClipboardCopy />
            Copy as text
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem variant="destructive" onClick={() => void removePrefab(id)}>
            <Trash2 />
            Delete
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default PrefabTile;
