import type { TNullable } from "@eoussama/core";
import type { IPalette, IPaletteColor } from "@satd/model";
import type { JSX } from "react";

import type { IFreshColor, IListedPalette } from "../../../core/types/palette.type.ts";
import type { IColorPickerProps } from "../../../core/types/props/color-picker.props.type.ts";

import { t } from "@satd/language";
import { findPaletteColor, MAX_PALETTE_COLORS, toNamedColor } from "@satd/model";
import { Plus } from "lucide-react";
import { useCallback, useLayoutEffect, useRef, useState } from "react";
import { addColor } from "../../../core/palette/add.helper.ts";
import { useListedPalettes } from "../../../hooks/listed-palettes.hook.ts";
import PaletteColor from "../../palettes/palette-color/PaletteColor.tsx";
import PaletteLine from "../../palettes/palette-line/PaletteLine.tsx";
import PaletteSwatches from "../../palettes/palette-swatches/PaletteSwatches.tsx";
import { Button } from "../../ui/button.tsx";
import ColorTracks from "../color-tracks/ColorTracks.tsx";
import GameColors from "../game-colors/GameColors.tsx";



/**
 * @description
 * What has the keys first in the picker, and in the page that takes its place
 */
const FIRST = "[data-first-focus]";

/**
 * @description
 * Keep palettes in the order they were in as the picker opened: with the first color that is picked from one the project comes to use it, and would have it
 * go before the others from under the pointer
 *
 * @param listed - The palettes
 * @param order - The ids of those there were, in their order
 * @returns The palettes, one that is new behind the others
 */
function keepOrder(listed: ReadonlyArray<IListedPalette>, order: ReadonlyArray<string>): ReadonlyArray<IListedPalette> {
  const toPlace = ({ palette: { id } }: IListedPalette): number => order.includes(id) ? order.indexOf(id) : order.length;

  return listed.toSorted((first, second) => toPlace(first) - toPlace(second));
}

/**
 * @description
 * A color picker: what any color is made with, and under it the game's own colors to pick at a click.
 *
 * For a color that can follow one of a palette it has the palettes between the two, once there are any, those of the project first,
 * and over it all what the color follows. More of them than there is room for scroll by themselves, and what a color is made with stays in view.
 * The color goes into a palette from there, under a name to be typed over, and the one it follows is changed on a page that takes the place of the picker.
 * With no palette at all there is one quiet line that makes the first.
 *
 * What was pressed goes away with most of what is done here. The keys are at what is meant next then, and never at nothing.
 *
 * @param props - The color picker props
 * @returns The rendered picker
 */
function ColorPicker(props: IColorPickerProps): JSX.Element {
  const { color, following, isMixed = false, isSolid, toGoal, onChange, onEnd, onPick, onStart, onTake } = props;
  const listed = useListedPalettes();
  const [order] = useState(() => listed.map(({ palette: { id } }) => id));
  const palettes = following === undefined ? [] : keepOrder(listed, order);
  const [isChanging, setIsChanging] = useState(false);
  const [fresh, setFresh] = useState<TNullable<IFreshColor>>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const nextRef = useRef<TNullable<string>>(null);
  const named = following?.named ?? null;
  const palette = palettes.find(({ palette: { id } }) => id === named?.palette)?.palette;
  const followed = named === null || palette === undefined ? undefined : findPaletteColor([palette], named);

  /**
   * @description
   * Have something in the picker take the keys once it shows what became of it
   *
   * @param selector - What finds it
   */
  const goTo = (selector: string): void => {
    nextRef.current = selector;
  };

  /**
   * @description
   * Put the color into a palette, and have what it is of follow it there. Its name is asked for next.
   *
   * @param holder - The palette, or null for the first one there is
   */
  const onAdd = (holder: TNullable<IPalette>): void => {
    setFresh(addColor(holder, color, following));
  };

  // The palettes are drawn anew only as they are others, and not with every move of a drag: there can be hundreds of colors in them.
  const doneRef = useRef({ add: onAdd, follow: following?.follow });
  const onAddTo = useCallback((holder: IPalette): void => doneRef.current.add(holder), []);
  const onPickFrom = useCallback((holder: IPalette, picked: IPaletteColor): void => doneRef.current.follow?.(toNamedColor(holder, picked)), []);

  useLayoutEffect(() => {
    doneRef.current = { add: onAdd, follow: following?.follow };
  });

  useLayoutEffect(() => {
    if (nextRef.current !== null) {
      rootRef.current?.querySelector<HTMLElement>(nextRef.current)?.focus({ preventScroll: true });
      nextRef.current = null;
    }
  });

  if (isChanging && palette !== undefined && followed !== undefined) {
    return (
      <div ref={rootRef}>
        <PaletteColor
          palette={palette}
          color={followed}
          onBack={() => {
            goTo("[data-change]");
            setIsChanging(false);
          }}
          onDelete={() => {
            goTo(FIRST);
            setIsChanging(false);
          }}
          onTake={toGoal === undefined ? undefined : onTake}
        />
      </div>
    );
  }

  return (
    <div ref={rootRef} className="flex w-58 flex-col gap-2" data-slot="color-picker">
      {following !== undefined && palettes.length > 0 && (
        <PaletteLine
          color={isMixed ? null : color}
          named={named}
          palettes={palettes}
          fresh={fresh}
          onNamed={(isLeft) => {
            setFresh(null);

            if (!isLeft) {
              goTo(FIRST);
            }
          }}
          onChange={() => {
            goTo(FIRST);
            setIsChanging(true);
          }}
          onLetGo={(name) => {
            goTo(FIRST);
            following.follow(null, t("generic.letGoOfName", { name }));
          }}
        />
      )}

      <ColorTracks color={color} isSolid={isSolid} onStart={onStart} onChange={onChange} onEnd={onEnd} onPick={onPick} onPipette={toGoal === undefined ? undefined : () => onTake?.(toGoal)} />

      {following !== undefined && palettes.length > 0 && (
        <div data-slot="palettes" className="-mx-2 flex max-h-42 shrink-0 flex-col gap-2 overflow-x-hidden overflow-y-auto ps-2 *:w-full *:max-w-58">
          {palettes.map(({ palette: other }) => (
            <PaletteSwatches
              key={other.id}
              palette={other}
              followed={named?.palette === other.id ? named.color : null}
              canAdd={!isMixed && other.colors.length < MAX_PALETTE_COLORS && other.colors.every(known => known.color !== color)}
              onAdd={onAddTo}
              onPick={onPickFrom}
            />
          ))}
        </div>
      )}

      <div className="flex flex-col gap-1">
        {palettes.length > 0 && <span className="flex h-5 items-center text-[0.6875rem] leading-4 text-muted-foreground">{t("generic.colorPicker.game")}</span>}
        <GameColors color={color} onPick={onPick} />
      </div>

      {following !== undefined && palettes.length === 0 && !isMixed && (
        <Button variant="ghost" size="sm" className="-mx-1 -mb-1 justify-start px-1.5" onClick={() => onAdd(null)}>
          <Plus className="size-3.5" />
          {t("generic.addToAPalette")}
        </Button>
      )}
    </div>
  );
}

export default ColorPicker;
