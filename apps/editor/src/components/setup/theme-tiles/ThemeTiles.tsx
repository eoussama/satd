import type { JSX } from "react";

import type { TTheme } from "../../../core/enums/theme.enum.ts";

import { Toggle } from "@base-ui/react/toggle";
import { ToggleGroup } from "@base-ui/react/toggle-group";
import { THEME_OPTIONS } from "../../../core/consts/setting-options.const.ts";
import { SETUP_TILE } from "../../../core/consts/setup.const.ts";
import { ETheme } from "../../../core/enums/theme.enum.ts";
import { cn } from "../../../core/utils/cn.ts";
import { useSettingsStore } from "../../../state/settings.state.ts";
import autoPicture from "./auto.svg";
import darkPicture from "./dark.svg";
import lightPicture from "./light.svg";



/**
 * @description
 * A small picture of the editor in each theme. Each is a file with colors of its own, since a page has the colors of one look at a time:
 * ThemeTiles.test.tsx holds them to those of the style sheet.
 */
const PICTURES: Readonly<Record<TTheme, string>> = {
  [ETheme.AUTO]: autoPicture,
  [ETheme.DARK]: darkPicture,
  [ETheme.LIGHT]: lightPicture,
};

/**
 * @description
 * The themes the editor can have, by a small picture of it in each. The one it has is framed, and one that is picked is in force at once.
 *
 * @returns The rendered tiles
 */
function ThemeTiles(): JSX.Element {
  const theme = useSettingsStore(state => state.settings.editor.theme);

  /**
   * @description
   * Give the editor the theme that was picked. A click on the one it has lets go of its tile, and changes nothing.
   *
   * @param pressed - The theme whose tile is pressed now, or nothing when none is
   */
  const pick = (pressed: string | undefined): void => {
    const picked = THEME_OPTIONS.find(({ value }) => value === pressed);

    if (picked !== undefined) {
      useSettingsStore.getState().setEditor({ theme: picked.value });
    }
  };

  return (
    <ToggleGroup className="grid grid-cols-3 gap-2" value={[theme]} onValueChange={([pressed]) => pick(pressed)}>
      {THEME_OPTIONS.map(({ value, label }) => (
        <Toggle key={value} value={value} className={cn(SETUP_TILE, "text-xs text-muted-foreground data-pressed:text-foreground")}>
          <img src={PICTURES[value]} alt="" width={112} height={60} draggable={false} className="block h-15 w-full object-cover" />
          <span className="border-t py-1 text-center">{label}</span>
        </Toggle>
      ))}
    </ToggleGroup>
  );
}

export default ThemeTiles;
