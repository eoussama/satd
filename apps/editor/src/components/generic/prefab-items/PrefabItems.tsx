import type { JSX } from "react";

import { t } from "@satd/language";
import { PIECE_KINDS, PIECE_TITLES } from "../../../core/consts/piece.const.ts";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { addPiece } from "../../../core/piece/place.helper.ts";
import { listPrefabs } from "../../../core/prefab/pick.helper.ts";
import { addPrefab } from "../../../core/prefab/place.helper.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import { DropdownMenuItem, DropdownMenuSeparator, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../../ui/dropdown-menu.tsx";
import KindIcon from "../kind-icon/KindIcon.tsx";



/**
 * @description
 * What comes ready-made and the prefabs of this browser as a submenu, each of which is put where the menu of the canvas was opened
 *
 * @returns The rendered submenu
 */
function PrefabItems(): JSX.Element {
  const prefabs = usePrefabStore(state => state.prefabs);

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <KindIcon kind={EToolKind.PREFAB} />
        {t("generic.prefabItems.prefab")}
      </DropdownMenuSubTrigger>

      <DropdownMenuSubContent className="max-h-80 max-w-64 overflow-y-auto">
        {PIECE_KINDS.map(kind => (
          <DropdownMenuItem key={kind} onClick={() => addPiece(kind)}>
            <KindIcon kind={EToolKind.PREFAB} />
            {PIECE_TITLES[kind]}
          </DropdownMenuItem>
        ))}

        {prefabs.length > 0 && <DropdownMenuSeparator />}

        {listPrefabs(prefabs).map(prefab => (
          <DropdownMenuItem key={prefab.id} onClick={() => addPrefab(prefab)}>
            <KindIcon kind={EToolKind.PREFAB} />
            <span className="truncate">{prefab.document.name}</span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuSubContent>
    </DropdownMenuSub>
  );
}

export default PrefabItems;
