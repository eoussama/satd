import type { JSX } from "react";

import type { IColorPickerProps } from "../../../core/types/props/color-picker.props.type.ts";

import { toNamedColor } from "@satd/model";
import { useListedPalettes } from "../../../hooks/listed-palettes.hook.ts";
import PaletteLine from "../../palettes/palette-line/PaletteLine.tsx";
import PaletteSwatches from "../../palettes/palette-swatches/PaletteSwatches.tsx";
import ColorTracks from "../color-tracks/ColorTracks.tsx";
import GameColors from "../game-colors/GameColors.tsx";



/**
 * @description
 * A color picker: what any color is made with, and under it the game's own colors to pick at a click.
 *
 * For a color that can follow one of a palette it has the palettes between the two, once there are any, those of the project first,
 * and over it all what the color follows. More of them than there is room for scroll by themselves, and what a color is made with stays in view.
 *
 * @param props - The color picker props
 * @returns The rendered picker
 */
function ColorPicker(props: IColorPickerProps): JSX.Element {
  const { color, following, isMixed = false, onPick, ...tracks } = props;
  const listed = useListedPalettes();
  const palettes = following === undefined ? [] : listed;

  return (
    <div className="flex w-58 flex-col gap-2" data-slot="color-picker">
      {following !== undefined && palettes.length > 0 && (
        <PaletteLine color={isMixed ? null : color} named={following.named} palettes={palettes} onLetGo={name => following.follow(null, `Let go of ${name}`)} />
      )}

      <ColorTracks color={color} onPick={onPick} {...tracks} />

      {following !== undefined && palettes.length > 0 && (
        <div data-slot="palettes" className="-mx-2 flex max-h-42 shrink-0 flex-col gap-2 overflow-x-hidden overflow-y-auto px-2 *:w-58">
          {palettes.map(({ palette }) => (
            <PaletteSwatches key={palette.id} palette={palette} named={following.named} onPick={picked => following.follow(toNamedColor(palette, picked))} />
          ))}
        </div>
      )}

      <div className="flex flex-col gap-1">
        {palettes.length > 0 && <span className="flex h-5 items-center text-[0.6875rem] leading-4 text-muted-foreground">Game</span>}
        <GameColors color={color} onPick={onPick} />
      </div>
    </div>
  );
}

export default ColorPicker;
