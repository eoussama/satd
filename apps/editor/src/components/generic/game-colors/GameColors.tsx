import type { JSX } from "react";

import type { IGameColorsProps } from "../../../core/types/props/game-colors.props.type.ts";

import { joinParts, t } from "@satd/language";
import { formatHexColor } from "@satd/model";
import { toCssColor } from "../../../core/color/color.helper.ts";
import { SWATCHES } from "../../../core/consts/color.const.ts";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * The game's own colors, to pick at a click: the ones a TextDraw starts with, and the ones its tokens color text with.
 *
 * @param props - The game colors props
 * @returns The rendered colors
 */
function GameColors(props: IGameColorsProps): JSX.Element {
  const { color, onPick } = props;

  return (
    <ul aria-label={t("generic.gameColors.gameColors")} className="flex justify-between forced-color-adjust-none">
      {SWATCHES.map(swatch => (
        <li key={swatch.title} className="flex">
          <Tooltip>
            <TooltipTrigger
              render={(
                <button
                  type="button"
                  tabIndex={0}
                  aria-label={joinParts([swatch.title, formatHexColor(swatch.color)])}
                  aria-pressed={swatch.color === color}
                  className="relative size-6 overflow-hidden rounded-sm border border-input bg-checker hover:border-muted-foreground focus-frame aria-pressed:border-foreground"
                  onClick={() => onPick(swatch.color)}
                />
              )}
            >
              <span className="absolute inset-0 inset-ring-popover in-aria-pressed:rounded-[inherit] in-aria-pressed:inset-ring-2" style={{ backgroundColor: toCssColor(swatch.color) }} />
            </TooltipTrigger>

            <TooltipContent>{joinParts([swatch.title, formatHexColor(swatch.color)])}</TooltipContent>
          </Tooltip>
        </li>
      ))}
    </ul>
  );
}

export default GameColors;
