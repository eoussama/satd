import type { JSX } from "react";

import { t } from "@satd/language";
import { returnsFocus } from "../../../core/utils/focus.ts";
import EditItems from "../../generic/edit-items/EditItems.tsx";
import { ContextMenuContent } from "../../ui/context-menu.tsx";



/**
 * @description
 * The menu of the list of layers, which a right click on a row opens: what can be done with the selected TextDraws.
 * When the menu closes to rename one or to edit its text, it leaves the focus to the field.
 *
 * @returns The rendered menu
 */
function LayerMenu(): JSX.Element {
  return (
    <ContextMenuContent aria-label={t("layers.layerMenu.layers")} finalFocus={returnsFocus}>
      <EditItems />
    </ContextMenuContent>
  );
}

export default LayerMenu;
