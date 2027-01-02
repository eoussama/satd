import type { JSX } from "react";

import type { IPrefabTileProps } from "../../../core/types/props/prefab-tile.props.type.ts";

import { t } from "@satd/language";
import { ClipboardCopy, Component, Ellipsis, FileDown, PencilLine, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { editPrefab } from "../../../core/prefab/copies.helper.ts";
import { copyPrefab, savePrefab } from "../../../core/prefab/file.helper.ts";
import { removePrefab, renamePrefab } from "../../../core/prefab/manage.helper.ts";
import { explainUnplaceable } from "../../../core/prefab/own.helper.ts";
import { useProjectStore } from "../../../state/project.state.ts";
import NameField from "../../generic/name-field/NameField.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import PutTile from "../put-tile/PutTile.tsx";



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
  const { document, id } = prefab;
  const { name } = document;
  const menuRef = useRef<HTMLButtonElement>(null);
  const [isRenaming, setIsRenaming] = useState(false);
  const problem = useProjectStore(() => explainUnplaceable(id));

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
    <div data-slot="prefab-item" className="relative flex min-w-0">
      <PutTile document={document} problem={problem} hasMenu selected={selected} isStop={isStop} onPick={onPick} onHold={onHold} />

      {isRenaming && (
        <div className="absolute inset-e-6.5 bottom-4 inset-s-0.5">
          <NameField
            name={name}
            label={t("common.prefabName")}
            onClose={(text, isLeft) => {
              void renamePrefab(id, text);
              setIsRenaming(false);

              if (!isLeft) {
                menuRef.current?.focus();
              }
            }}
          />
        </div>
      )}

      <DropdownMenu>
        <Tooltip>
          <TooltipTrigger render={<DropdownMenuTrigger ref={menuRef} render={<Button variant="ghost" size="icon-sm" aria-label={t("common.moreOfName", { name })} className="absolute inset-e-0.5 bottom-1 text-muted-foreground" />} />}>
            <Ellipsis className="size-3.5" />
          </TooltipTrigger>

          <TooltipContent className="h-auto min-h-6 py-0.75 wrap-anywhere whitespace-normal">{t("common.moreOfName", { name })}</TooltipContent>
        </Tooltip>

        <DropdownMenuContent align="end" className="min-w-48" finalFocus={() => !isRenaming}>
          <DropdownMenuItem onClick={() => void edit()}>
            <Component />
            {t("common.editTheOriginal")}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => setIsRenaming(true)}>
            <PencilLine />
            {t("common.rename")}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem onClick={() => void savePrefab(prefab)}>
            <FileDown />
            {t("common.saveToAFile")}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => void copyPrefab(prefab)}>
            <ClipboardCopy />
            {t("common.copyAsText")}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem variant="destructive" onClick={() => void removePrefab(id)}>
            <Trash2 />
            {t("common.delete")}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </div>
  );
}

export default PrefabTile;
