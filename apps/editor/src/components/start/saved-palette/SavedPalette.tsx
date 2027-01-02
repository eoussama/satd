import type { JSX } from "react";

import type { ISavedPaletteProps } from "../../../core/types/props/saved-palette.props.type.ts";

import { t } from "@satd/language";
import { PencilLine, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { removeSavedPalette, renameSavedPalette } from "../../../core/start/palette.helper.ts";
import NameField from "../../generic/name-field/NameField.tsx";
import ColorDot from "../../palettes/color-dot/ColorDot.tsx";
import { DropdownMenuItem, DropdownMenuSeparator } from "../../ui/dropdown-menu.tsx";
import SavedMenu from "../saved-menu/SavedMenu.tsx";



/**
 * @description
 * How many colors of a palette show. The others are counted.
 */
const DOTS = 8;

/**
 * @description
 * A palette this browser keeps for every project: its first colors, its name, how many it has, and a menu with what is done with it.
 * Its colors are changed in a project, where what follows them shows.
 *
 * @param props - The saved palette props
 * @returns The rendered row
 */
function SavedPalette(props: ISavedPaletteProps): JSX.Element {
  const { palette } = props;
  const { colors, name } = palette;
  const menuRef = useRef<HTMLButtonElement>(null);
  const [isRenaming, setIsRenaming] = useState(false);

  return (
    <div data-slot="saved-palette" className="flex h-11 items-center gap-3 border-b pe-1.5 ps-3 last:border-b-0">
      <span className="flex shrink-0 items-center gap-1">
        {colors.slice(0, DOTS).map(({ color, id }) => <ColorDot key={id} color={color} className="size-5 rounded-full" />)}
        {colors.length > DOTS && <span className="text-xs text-muted-foreground tabular-nums">{`+${colors.length - DOTS}`}</span>}
      </span>

      <span className="min-w-0 flex-1">
        {isRenaming
          ? (
              <NameField
                name={name}
                label={t("palettes.nameOfThePalette")}
                onClose={(next, isLeft) => {
                  setIsRenaming(false);
                  renameSavedPalette(palette, next);

                  if (!isLeft) {
                    menuRef.current?.focus();
                  }
                }}
              />
            )
          : <span dir="auto" title={name} className="block truncate text-sm font-medium">{name}</span>}
      </span>

      <span className="shrink-0 text-xs text-muted-foreground tabular-nums max-sm:hidden">{t("common.colors", { count: colors.length })}</span>

      <SavedMenu name={name} buttonRef={menuRef}>
        <DropdownMenuItem onClick={() => setIsRenaming(true)}>
          <PencilLine />
          {t("common.rename")}
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <DropdownMenuItem variant="destructive" onClick={() => void removeSavedPalette(palette)}>
          <Trash2 />
          {t("common.delete")}
        </DropdownMenuItem>
      </SavedMenu>
    </div>
  );
}

export default SavedPalette;
