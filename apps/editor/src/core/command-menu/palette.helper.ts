import type { TNullable } from "@eoussama/core";
import type { IPalette, IPaletteColor } from "@satd/model";

import type { IMenuColor, IMenuItem } from "../types/menu.type.ts";
import type { IPaletteDrag } from "../types/palette.type.ts";

import { t } from "@satd/language";
import { formatHexColor } from "@satd/model";

import { useDocumentStore } from "../../state/document.state.ts";
import { usePaletteStore } from "../../state/palette.state.ts";
import { EMenuControl } from "../enums/menu-control.enum.ts";
import { EMenuGroup } from "../enums/menu-group.enum.ts";
import { EMenuMark } from "../enums/menu-mark.enum.ts";
import { readPalettesPart, toValueChange } from "../palette/add.helper.ts";
import { toControlPage } from "./control.helper.ts";
import { remember } from "./library.helper.ts";
import { readPalettes } from "./trial.helper.ts";



/**
 * @description
 * Make what gives a color of a palette another value, wherever it is used
 *
 * @param palette - The palette
 * @param color - The color
 * @returns The control
 */
function toValueControl(palette: IPalette, color: IPaletteColor): IMenuColor {
  let drag: TNullable<IPaletteDrag> = null;

  return {
    id: `palette:${palette.id}:${color.id}`,
    group: EMenuGroup.PALETTES,
    title: color.name,
    kind: EMenuControl.COLOR,
    // It is the value the color has as the menu lists it, and not one that only shows.
    read: () => color.color,
    write: value => void readPalettesPart().changePalette(palette.id, toValueChange(color.id, value)),
    show: value => drag?.move(toValueChange(color.id, value)),
    trial: () => {
      drag = readPalettesPart().dragPalette(palette.id, t("common.changeName", { name: color.name }));

      return () => {
        drag?.end(false);
        drag = null;
      };
    },
  };
}

/**
 * @description
 * List the colors of the palettes by their names, those of the project first. Each opens the level its value is typed or picked on, which changes it wherever it is used.
 */
export const listPaletteItems: () => ReadonlyArray<IMenuItem> = remember(
  () => [useDocumentStore.getState().history, usePaletteStore.getState().palettes],
  () => readPalettes().flatMap(({ palette }) => palette.colors.map((color): IMenuItem => {
    const control = toValueControl(palette, color);

    return {
      id: control.id,
      group: control.group,
      title: color.name,
      place: palette.name,
      words: t("commandMenu.changeNamePaletteName2", { name: color.name, name2: palette.name }),
      value: formatHexColor(color.color),
      mark: { kind: EMenuMark.COLOR, color: color.color, isNamed: true },
      open: () => toControlPage(control),
    };
  })),
);
