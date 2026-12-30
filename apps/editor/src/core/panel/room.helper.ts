import type { TPanel } from "../enums/panel.enum.ts";

import { useSettingsStore } from "../../state/settings.state.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { hasRoomForBoth } from "./panel.helper.ts";



/**
 * @description
 * Keep room for the stage beside the text and the side panel, for as long as the editor shows. In a window that has none for both,
 * the text takes the place of the side panel, which comes back once the text closes, or the window has the room again.
 * A side panel that is opened beside the text there takes the place of the text, for it was asked for last.
 *
 * @returns Stops keeping it
 */
export function watchRoom(): () => void {
  let isDisplaced = false;
  let isArranging = false;

  /**
   * @description
   * Toggle a panel, without taking that for what the user asks for
   *
   * @param panel - The panel
   */
  const toggle = (panel: TPanel): void => {
    isArranging = true;
    useSettingsStore.getState().togglePanel(panel);
    isArranging = false;
  };

  /**
   * @description
   * Have one of the two give way where both have no room, and give the side panel back once it has
   *
   * @param isAsked - Whether the side panel was just opened, which is what the room is then for
   */
  const arrange = (isAsked: boolean): void => {
    const { settings } = useSettingsStore.getState();
    const { [EPanel.SHEET]: sheet, [EPanel.SIDE]: side } = settings.panels;
    const isRoomy = sheet.collapsed || hasRoomForBoth(settings, window.innerWidth);

    if (!side.collapsed) {
      isDisplaced = !isRoomy && !isAsked;

      if (!isRoomy) {
        toggle(isAsked ? EPanel.SHEET : EPanel.SIDE);
      }
    }
    else if (isDisplaced && isRoomy) {
      isDisplaced = false;
      toggle(EPanel.SIDE);
    }
  };

  const onResize = (): void => arrange(false);
  const unsubscribe = useSettingsStore.subscribe(({ settings: { panels } }, { settings: { panels: before } }) => {
    const [isSide, isSheet] = [EPanel.SIDE, EPanel.SHEET].map(panel => panels[panel].collapsed !== before[panel].collapsed);

    if (!isArranging && (isSide === true || isSheet === true)) {
      arrange(isSide === true && !panels[EPanel.SIDE].collapsed);
    }
  });

  window.addEventListener("resize", onResize);
  onResize();

  return () => {
    unsubscribe();
    window.removeEventListener("resize", onResize);
  };
}
