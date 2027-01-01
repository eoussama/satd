import type { JSX } from "react";

import type { INamedColorsProps } from "../../../core/types/props/named-colors.props.type.ts";

import { t } from "@satd/language";
import { formatHexColor } from "@satd/model";
import { useId } from "react";
import { FOUND_ROW_HEIGHT } from "../../../core/consts/import.const.ts";
import { useImportStore } from "../../../state/import.state.ts";
import ColorDot from "../../palettes/color-dot/ColorDot.tsx";
import { Switch } from "../../ui/switch.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";



/**
 * @description
 * How many of the colors show at once. The others are scrolled to, so that the TextDraws that were found keep room.
 */
const COLORS_SHOWN = 4;

/**
 * @description
 * What the switch does
 */
const HINT = t("import.keepTheNamesTheScriptHasFor");

/**
 * @description
 * The colors some code has a name for, each as it is called in a palette, and the switch that has them come in as one.
 *
 * @param props - The named colors props
 * @returns The rendered section
 */
function NamedColors(props: INamedColorsProps): JSX.Element {
  const { colors } = props;
  const asPalette = useImportStore(state => state.asPalette);
  const id = useId();

  return (
    <section aria-label={t("import.namedColors.namedColors")} className="flex shrink-0 flex-col">
      <div className="flex h-8 shrink-0 items-center gap-2 border-y px-3 text-xs">
        <h3 className="flex items-center gap-2 font-semibold">
          {t("import.namedColors")}
          <span className="font-normal text-muted-foreground tabular-nums">{colors.length}</span>
        </h3>

        <label htmlFor={`${id}-switch`} className="ml-auto text-muted-foreground">{t("import.asAPalette")}</label>

        <Tooltip>
          <TooltipTrigger render={<Switch id={`${id}-switch`} aria-label={t("import.asAPalette")} aria-describedby={`${id}-hint`} checked={asPalette} onCheckedChange={useImportStore.getState().setAsPalette} />} />
          <TooltipContent align="end" className="h-auto max-w-72 py-1 whitespace-normal">{HINT}</TooltipContent>
        </Tooltip>

        <span id={`${id}-hint`} hidden>{HINT}</span>
      </div>

      <ul
        aria-label={t("import.colorsTheCodeHasANameFor")}
        tabIndex={colors.length > COLORS_SHOWN ? 0 : undefined}
        className="overflow-x-hidden overflow-y-auto focus-frame [--frame-offset:-2px]"
        style={{ maxHeight: COLORS_SHOWN * FOUND_ROW_HEIGHT }}
      >
        {colors.map(({ color, define, name }) => (
          <li key={define} title={define} className="flex items-center gap-2 px-3 text-xs" style={{ height: FOUND_ROW_HEIGHT }}>
            <ColorDot color={color} />
            <span className="min-w-0 flex-1 truncate font-medium">{name}</span>
            <span className="shrink-0 text-muted-foreground tabular-nums">{formatHexColor(color)}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

export default NamedColors;
