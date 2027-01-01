import type { TNullable } from "@eoussama/core";
import type { TColor } from "@satd/model";
import type { JSX } from "react";

import type { IPaletteDrag } from "../../../core/types/palette.type.ts";
import type { IPaletteColorProps } from "../../../core/types/props/palette-color.props.type.ts";
import type { IColorGoal } from "../../../core/types/sample.type.ts";

import { t } from "@satd/language";
import { ChevronLeft } from "lucide-react";
import { useEffect, useMemo, useRef } from "react";
import { readPalettesPart, toValueChange } from "../../../core/palette/add.helper.ts";
import { describeUse } from "../../../core/palette/use.helper.ts";
import { toGivenColor } from "../../../core/sample/give.helper.ts";
import { useSettledDocument } from "../../../hooks/settled-document.hook.ts";
import ColorInput from "../../generic/color-input/ColorInput.tsx";
import ColorTracks from "../../generic/color-tracks/ColorTracks.tsx";
import { Button } from "../../ui/button.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ColorName from "../color-name/ColorName.tsx";



/**
 * @description
 * The page a color of a palette is changed on, wherever it is used: its name, its value, what it is made with, how often it is used, and the way to take it out.
 *
 * What follows it on the canvas goes along with a drag, which is one step. A key and a value that is typed are one each.
 * What followed one that is taken out keeps the color, and is free.
 *
 * @param props - The palette color props
 * @returns The rendered page
 */
function PaletteColor(props: IPaletteColorProps): JSX.Element {
  const { palette, color, fresh = null, onBack, onDelete, onTake } = props;
  const { id, name, color: value } = color;
  const settled = useSettledDocument(({ history }) => history.present.state);
  // Every color of the document is counted, which a drag has no time for with thousands of them.
  const use = useMemo(() => describeUse(settled, { palette: palette.id, color: id }), [settled, palette.id, id]);
  const dragRef = useRef<TNullable<IPaletteDrag>>(null);

  const onSet = (next: TColor): void => void readPalettesPart().changePalette(palette.id, toValueChange(id, next));

  /**
   * @description
   * Take the color out of its palette
   */
  const onRemove = (): void => {
    onDelete();
    readPalettesPart().changePalette(palette.id, current => ({ ...current, colors: current.colors.filter(other => other.id !== id) }));
  };

  /**
   * @description
   * Have a color that is taken from the canvas be this one
   *
   * @param back - What has the keys again after that
   * @returns What the color is taken for
   */
  const toGoal = (back: IColorGoal["back"]): IColorGoal => ({ hint: t("palettes.clickToTakeAColorForName", { name, name2: palette.name }), give: taken => onSet(toGivenColor(taken, value)), back });

  // The page can go in the middle of a drag, as with a palette another window deletes. What was dragged is given up then.
  useEffect(() => () => dragRef.current?.end(false), []);

  return (
    <div data-slot="palette-color" className="flex w-58 flex-col gap-2">
      <div className="flex h-6 items-center gap-1">
        {onBack !== undefined && (
          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={t("palettes.paletteColor.back")} className="-ms-1" onClick={onBack} />}>
              <ChevronLeft className="rtl:-scale-x-100" />
            </TooltipTrigger>

            <TooltipContent side="top" align="start">{t("palettes.paletteColor.back")}</TooltipContent>
          </Tooltip>
        )}

        <h2 title={palette.name} className="min-w-0 flex-1 truncate text-xs font-semibold">{palette.name}</h2>
      </div>

      <div className="flex gap-1.5">
        <ColorName palette={palette} color={color} fresh={fresh} isFirst={fresh !== null} />
        <ColorInput title={t("palettes.paletteColor.value")} value={value} isFirst={fresh === null} className="w-26 flex-none" onSet={onSet} />
      </div>

      <ColorTracks
        color={value}
        onStart={() => {
          dragRef.current = readPalettesPart().dragPalette(palette.id, t("common.changeName", { name }));
        }}
        onChange={next => dragRef.current?.move(toValueChange(id, next))}
        onEnd={(keep) => {
          dragRef.current?.end(keep);
          dragRef.current = null;
        }}
        onPick={onSet}
        onPipette={onTake === undefined ? undefined : () => onTake(toGoal)}
      />

      <div className="flex min-h-6 items-center justify-between gap-1">
        <span data-slot="palette-use" className="min-w-0 text-[0.6875rem] leading-4 text-pretty text-muted-foreground">{use}</span>
        <Button variant="ghost" size="sm" aria-label={t("palettes.deleteName", { name })} className="-me-1 px-1.5" onClick={onRemove}>{t("palettes.paletteColor.delete")}</Button>
      </div>
    </div>
  );
}

export default PaletteColor;
