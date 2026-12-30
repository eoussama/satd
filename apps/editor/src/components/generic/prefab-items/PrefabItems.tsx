import type { JSX } from "react";

import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { listPrefabs } from "../../../core/prefab/pick.helper.ts";
import { addPrefab } from "../../../core/prefab/place.helper.ts";
import { usePrefabStore } from "../../../state/prefab.state.ts";
import { DropdownMenuItem, DropdownMenuSub, DropdownMenuSubContent, DropdownMenuSubTrigger } from "../../ui/dropdown-menu.tsx";
import KindIcon from "../kind-icon/KindIcon.tsx";



/**
 * @description
 * The prefabs of this browser as a submenu, each of which is put where the menu of the canvas was opened. While there is none there is no submenu.
 *
 * @returns The rendered submenu, or null while there is no prefab
 */
function PrefabItems(): JSX.Element | null {
  const prefabs = usePrefabStore(state => state.prefabs);

  if (prefabs.length === 0) {
    return null;
  }

  return (
    <DropdownMenuSub>
      <DropdownMenuSubTrigger>
        <KindIcon kind={EToolKind.PREFAB} />
        Prefab
      </DropdownMenuSubTrigger>

      <DropdownMenuSubContent className="max-h-80 max-w-64 overflow-y-auto">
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
