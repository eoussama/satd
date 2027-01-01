import type { JSX } from "react";

import type { IPaletteLineProps } from "../../../core/types/props/palette-line.props.type.ts";

import { t } from "@satd/language";
import { findPaletteColor } from "@satd/model";
import { Pencil, Unlink } from "lucide-react";
import { writeAlone } from "../../../core/palette/name.helper.ts";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ColorDot from "../color-dot/ColorDot.tsx";
import ColorName from "../color-name/ColorName.tsx";



/**
 * @description
 * The line over the picker of a color that can follow one of a palette: which color of which palette it follows, with the way to change that wherever it is used,
 * and to let go of it and keep the color. The name of one that was only just made is asked for in it.
 * It is there for a color that is free as well, and says so: the first pixel of a drag lets go of a palette, and nothing under it is to move with that.
 *
 * @param props - The palette line props
 * @returns The rendered line
 */
function PaletteLine(props: IPaletteLineProps): JSX.Element {
  const { color, fresh, named, palettes, onChange, onLetGo, onNamed } = props;
  const palette = palettes.find(({ palette: { id } }) => id === named?.palette)?.palette;
  const followed = named === null || palette === undefined ? undefined : findPaletteColor([palette], named);

  if (named === null || palette === undefined || followed === undefined) {
    return (
      <div data-slot="palette-line" className="flex h-6 items-center gap-1.5 text-xs text-muted-foreground">
        <ColorDot color={color} className="rounded-sm" />
        {color === null ? t("palettes.paletteLine.mixed") : t("palettes.notFromAPalette")}
      </div>
    );
  }

  const name = writeAlone(followed.name, named);
  const isNaming = fresh?.palette === palette.id && fresh.color === followed.id;
  const change = t("palettes.changeNameWhereverItIsUsed", { name: followed.name });
  const letGo = t("palettes.letGoOfNameAndKeepThe", { name: followed.name });

  return (
    <div data-slot="palette-line" className="flex h-6 items-center gap-1.5 text-xs">
      <ColorDot color={color} />

      {isNaming
        ? <ColorName palette={palette} color={followed} fresh={fresh} onClose={onNamed} />
        : (
            <>
              <span title={name} className="min-w-0 truncate font-medium">{name}</span>
              {" "}
              <span title={palette.name} className="min-w-8 flex-1 truncate text-muted-foreground">{palette.name}</span>
            </>
          )}

      <div className="-me-1 flex shrink-0">
        <Tooltip>
          <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={change} data-change="" onClick={onChange} />}>
            <Pencil />
          </TooltipTrigger>

          <TooltipContent side="top" align="end">{change}</TooltipContent>
        </Tooltip>

        <Tooltip>
          <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={letGo} onClick={() => onLetGo(followed.name)} />}>
            <Unlink />
          </TooltipTrigger>

          <TooltipContent side="top" align="end">{letGo}</TooltipContent>
        </Tooltip>
      </div>
    </div>
  );
}

export default PaletteLine;
