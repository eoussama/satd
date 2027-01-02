import type { JSX, KeyboardEvent } from "react";

import type { IPaletteRowProps } from "../../../core/types/props/palette-row.props.type.ts";

import { joinParts, t } from "@satd/language";
import { MAX_PALETTE_COLORS } from "@satd/model";
import { AppWindow, ChevronRight, ClipboardCopy, Ellipsis, PencilLine, Plus, Trash2 } from "lucide-react";
import { memo, useId, useLayoutEffect, useRef, useState } from "react";
import { readyCopies } from "../../../core/clipboard/ready.helper.ts";
import { EPaletteStanding } from "../../../core/enums/palette-standing.enum.ts";
import { readPalettesPart } from "../../../core/palette/add.helper.ts";
import { copyPalette } from "../../../core/palette/copy.helper.ts";
import { toPaletteId } from "../../../core/palette/entry.helper.ts";
import { addShownColor, givePaletteName } from "../../../core/palette/section.helper.ts";
import { usePaletteListStore } from "../../../state/palette-list.state.ts";
import NameField from "../../generic/name-field/NameField.tsx";
import { Button } from "../../ui/button.tsx";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from "../../ui/dropdown-menu.tsx";
import { Tooltip, TooltipContent, TooltipTrigger } from "../../ui/tooltip.tsx";
import ColorDot from "../color-dot/ColorDot.tsx";
import PaletteEntry from "../palette-entry/PaletteEntry.tsx";
import PaletteStanding from "../palette-standing/PaletteStanding.tsx";



/**
 * @description
 * How many colors show behind the name of a palette that is closed. The others are counted.
 */
const DOTS = 5;

/**
 * @description
 * A palette in the list of them: a row that opens and closes, with the way to add a color and a menu of what else is done with it, and its colors under it while it is open.
 * Closed it shows the first of them as small dots behind its name: a palette is known by its look sooner than by a number.
 * A double click on the name renames it, and so does F2. The arrow keys go through its colors, at which the Tab key stops once.
 *
 * @param props - The palette row props
 * @returns The rendered palette
 */
function PaletteRow(props: IPaletteRowProps): JSX.Element {
  const { listed, isOpen, isRenaming, shown, onDelete } = props;
  const { palette, standing } = listed;
  const { colors, id, name } = palette;
  const standingId = useId();
  const { fold, rename } = usePaletteListStore.getState();
  const [gone, setGone] = useState<string>();
  const listRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);
  const isNamedRef = useRef(false);
  const stop = [gone, shown].find(known => colors.some(color => color.id === known)) ?? colors[0]?.id;
  const [add, more] = [t("palettes.addAColorToName", { name }), t("common.moreOfName", { name })];
  const isFull = colors.length >= MAX_PALETTE_COLORS;

  /**
   * @description
   * Have the row take the keys again once its name was given, unless its field was left for something else
   *
   * @param isLeft - Whether it was
   */
  const onNamed = (isLeft: boolean): void => {
    isNamedRef.current = !isLeft;
  };

  useLayoutEffect(() => {
    if (!isRenaming && isNamedRef.current) {
      isNamedRef.current = false;
      buttonRef.current?.focus();
    }
  }, [isRenaming]);

  /**
   * @description
   * Go through the colors with the arrow keys, and to the first and the last one with Home and End
   *
   * @param event - The key press
   */
  const onKeyDown = (event: KeyboardEvent<HTMLDivElement>): void => {
    const rows = Array.from(listRef.current?.querySelectorAll("button") ?? []);
    const index = rows.findIndex(row => row === document.activeElement);
    const steps: Readonly<Record<string, number>> = { ArrowUp: index - 1, ArrowDown: index + 1, Home: 0, End: rows.length - 1 };
    const next = steps[event.key];

    if (next !== undefined) {
      event.preventDefault();
      rows[next]?.focus();
    }
  };

  return (
    <div role="group" aria-label={name} data-slot="palette-row" data-palette={id}>
      <div className="flex h-7 items-center gap-1 px-2 hover:bg-muted">
        {isRenaming
          ? (
              <>
                <span className="size-6 shrink-0" />
                <NameField
                  name={name}
                  label={t("palettes.nameOfThePalette")}
                  className="min-w-0 flex-1 font-medium"
                  onClose={(text, isLeft) => {
                    givePaletteName(palette, text);
                    onNamed(isLeft);
                  }}
                />
              </>
            )
          : (
              <button
                ref={buttonRef}
                id={toPaletteId(id)}
                type="button"
                tabIndex={0}
                aria-expanded={isOpen}
                aria-describedby={standing === EPaletteStanding.SHARED ? undefined : standingId}
                aria-label={joinParts([name, t("common.colors", { count: colors.length })])}
                className="group/fold flex h-7 min-w-0 flex-1 items-center gap-1 rounded-md text-start text-xs focus-frame [--frame-offset:-2px]"
                onClick={() => fold(id, !isOpen)}
                onDoubleClick={(event) => {
                  // The arrow alone opens and closes, however fast it is pressed.
                  if (event.target instanceof Element && event.target.closest("[data-slot=palette-fold]") === null) {
                    rename({ id, mergeKey: null });
                  }
                }}
                onKeyDown={(event) => {
                  if (event.key === "F2") {
                    event.preventDefault();
                    event.stopPropagation();
                    rename({ id, mergeKey: null });
                  }
                }}
              >
                <span data-slot="palette-fold" className="flex size-6 shrink-0 items-center justify-center text-muted-foreground">
                  <ChevronRight className="size-3.5 transition-transform group-aria-expanded/fold:rotate-90 rtl:-scale-x-100 rtl:group-aria-expanded/fold:-rotate-90 motion-reduce:transition-none" />
                </span>

                <span title={name} className="min-w-0 truncate font-medium">{name}</span>

                {!isOpen && colors.length > 0 && (
                  <span data-slot="palette-dots" className="ms-1 flex shrink-0 items-center gap-0.5 @max-[14rem]:hidden">
                    {colors.slice(0, DOTS).map(color => <ColorDot key={color.id} color={color.color} className="size-2.25" />)}
                    {colors.length > DOTS && <span className="ps-0.5 text-muted-foreground tabular-nums">{`+${colors.length - DOTS}`}</span>}
                  </span>
                )}
              </button>
            )}

        <div className="flex shrink-0">
          <Tooltip>
            <TooltipTrigger render={<Button variant="ghost" size="icon-sm" aria-label={add} disabled={isFull} focusableWhenDisabled onClick={() => addShownColor(palette)} />}>
              <Plus />
            </TooltipTrigger>

            <TooltipContent align="end">{isFull ? t("palettes.aPaletteHasMaxpalettecolorsColorsAtMost", { maxPaletteColors: MAX_PALETTE_COLORS }) : add}</TooltipContent>
          </Tooltip>

          <DropdownMenu onOpenChange={isShown => isShown && readyCopies()}>
            <Tooltip>
              <TooltipTrigger render={<DropdownMenuTrigger render={<Button variant="ghost" size="icon-sm" aria-label={more} />} />}>
                <Ellipsis />
              </TooltipTrigger>

              <TooltipContent align="end">{more}</TooltipContent>
            </Tooltip>

            {/* The field a palette is renamed in has the keys, and what is in the place of one that is gone. */}
            <DropdownMenuContent align="end" className="min-w-40" finalFocus={() => document.getElementById(toPaletteId(id)) !== null && usePaletteListStore.getState().renaming === null}>
              <DropdownMenuItem onClick={() => rename({ id, mergeKey: null })}>
                <PencilLine />
                {t("common.rename")}
              </DropdownMenuItem>

              <DropdownMenuItem onClick={() => void copyPalette(palette)}>
                <ClipboardCopy />
                {t("common.copyAsText")}
              </DropdownMenuItem>

              {standing === EPaletteStanding.OTHER && (
                <DropdownMenuItem onClick={() => readPalettesPart().sharePalette(id)}>
                  <AppWindow />
                  {t("palettes.useThisOneInThisBrowser")}
                </DropdownMenuItem>
              )}

              <DropdownMenuSeparator />

              <DropdownMenuItem variant="destructive" onClick={() => onDelete(palette)}>
                <Trash2 />
                {t("common.delete")}
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <PaletteStanding id={standingId} listed={listed} />

      {isOpen && colors.length > 0 && (
        <div ref={listRef} role="toolbar" aria-orientation="vertical" aria-label={t("palettes.paletteRow.colorsOfName", { name })} onKeyDown={onKeyDown} onFocus={event => setGone(event.target.dataset.color)}>
          {colors.map(color => <PaletteEntry key={color.id} palette={id} color={color} isOn={color.id === shown} isStop={color.id === stop} />)}
        </div>
      )}
    </div>
  );
}

export default memo(PaletteRow);
