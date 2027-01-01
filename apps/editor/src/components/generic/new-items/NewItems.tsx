import type { JSX } from "react";

import { t } from "@satd/language";
import { ECommand } from "../../../core/enums/command.enum.ts";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import CommandMenuItem from "../command-menu-item/CommandMenuItem.tsx";
import KindIcon from "../kind-icon/KindIcon.tsx";
import PrefabItems from "../prefab-items/PrefabItems.tsx";



/**
 * @description
 * The items of a menu that add a TextDraw of each kind to the document: text, a box, a sprite and a model preview, and what comes ready-made with the prefabs there are.
 * They are those of the menu of the canvas, which has them put where it was opened.
 *
 * @returns The rendered items
 */
function NewItems(): JSX.Element {
  return (
    <>
      <CommandMenuItem command={ECommand.NEW_TEXTDRAW} label={t("generic.newItems.text")}>
        <KindIcon kind={ETextDrawKind.TEXT} />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.NEW_BOX} label={t("generic.newItems.box")}>
        <KindIcon kind={ETextDrawKind.BOX} />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.NEW_SPRITE} label={t("generic.newItems.sprite")}>
        <KindIcon kind={ETextDrawKind.SPRITE} />
      </CommandMenuItem>

      <CommandMenuItem command={ECommand.NEW_PREVIEW} label={t("generic.newItems.modelPreview")}>
        <KindIcon kind={ETextDrawKind.PREVIEW} />
      </CommandMenuItem>

      <PrefabItems />
    </>
  );
}

export default NewItems;
