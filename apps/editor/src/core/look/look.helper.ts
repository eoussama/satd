import type { TLook } from "../enums/look.enum.ts";
import type { TTheme } from "../enums/theme.enum.ts";

import { useLookStore } from "../../state/look.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { LIGHT_QUERY } from "../consts/look.const.ts";
import { ELook } from "../enums/look.enum.ts";
import { ETheme } from "../enums/theme.enum.ts";



/**
 * @description
 * Tell the look a theme stands for
 *
 * @param theme - The theme
 * @param isSystemLight - Whether the system is light now
 * @returns The look
 */
export function toLook(theme: TTheme, isSystemLight: boolean): TLook {
  if (theme === ETheme.AUTO) {
    return isSystemLight ? ELook.LIGHT : ELook.DARK;
  }

  return theme === ETheme.LIGHT ? ELook.LIGHT : ELook.DARK;
}

/**
 * @description
 * Give the page a look: every color of the style sheet, and the color the browser gives its own bar, or the title bar of the installed editor.
 *
 * All of it changes at once. A control that fades from one color to another as it is pointed at would fade here too, each in its own time,
 * so nothing fades while the look changes: the styles are worked out before fading is let in again.
 *
 * @param look - The look
 */
export function showLook(look: TLook): void {
  const root = document.documentElement;

  root.dataset.switching = "";
  root.dataset.look = look;
  document.querySelector("meta[name=theme-color]")?.setAttribute("content", getComputedStyle(root).getPropertyValue("--panel").trim());
  delete root.dataset.switching;
}

/**
 * @description
 * Have the page look the way the settings ask for from now on: as the theme is changed, in this window or in another one,
 * and as the system goes from light to dark and back while the theme follows it.
 * The store of the look is told once the page has it.
 *
 * @returns Stops the watching, and leaves the page as it looks
 */
export function watchLook(): () => void {
  const system = window.matchMedia(LIGHT_QUERY);

  /**
   * @description
   * Give the page the look it should have, unless it has it
   */
  const update = (): void => {
    const look = toLook(useSettingsStore.getState().settings.editor.theme, system.matches);

    if (look !== document.documentElement.dataset.look) {
      showLook(look);
    }

    useLookStore.getState().take(look);
  };

  update();
  system.addEventListener("change", update);

  const unsubscribe = useSettingsStore.subscribe(update);

  return () => {
    system.removeEventListener("change", update);
    unsubscribe();
  };
}
