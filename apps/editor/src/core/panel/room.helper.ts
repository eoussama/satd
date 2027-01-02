import { useHelpStore } from "../../state/help.state.ts";
import { useSettingsStore } from "../../state/settings.state.ts";
import { EPanel } from "../enums/panel.enum.ts";
import { getHelpRoom } from "../help/room.helper.ts";
import { hasRoomForBoth } from "./panel.helper.ts";



/**
 * @description
 * Keep room for the stage beside the text and the side panel, for as long as the editor shows. In a window that has none for both,
 * as where the help takes some of it, the text takes the place of the side panel, which comes back once the text closes, or the window has the room again.
 * That it gives way is of this window: the browser keeps it as open, so it comes back as well where the page was loaded again meanwhile,
 * and stays in another window that has the room.
 * A side panel that is opened beside the text there takes the place of the text, for it was asked for last. One that another window opens does not.
 *
 * @returns Stops keeping it
 */
export function watchRoom(): () => void {
  let isArranging = false;

  /**
   * @description
   * Have one of the two give way where both have no room, and give the side panel back once it has
   *
   * @param isAsked - Whether the side panel was just opened, which is what the room is then for
   */
  const arrange = (isAsked: boolean): void => {
    const { displaced, displaceSide, settings, togglePanel } = useSettingsStore.getState();
    const { [EPanel.SHEET]: sheet, [EPanel.SIDE]: side } = settings.panels;
    const isRoomy = sheet.collapsed || hasRoomForBoth(settings, window.innerWidth, getHelpRoom());

    // What gives way and comes back here is not what the user asks for.
    isArranging = true;

    if (!side.collapsed && !isRoomy) {
      if (isAsked) {
        togglePanel(EPanel.SHEET);
      }
      else {
        displaceSide(true);
      }
    }
    else if (displaced && isRoomy) {
      displaceSide(false);
    }

    isArranging = false;
  };

  const onResize = (): void => arrange(false);
  const unsubscribe = useSettingsStore.subscribe(({ displaced, settings: { panels } }, { displaced: wasDisplaced, settings: { panels: before } }) => {
    const [isSide, isSheet] = [EPanel.SIDE, EPanel.SHEET].map(panel => panels[panel].collapsed !== before[panel].collapsed);

    if (!isArranging && (isSide === true || isSheet === true || displaced !== wasDisplaced)) {
      arrange(isSide === true && !panels[EPanel.SIDE].collapsed);
    }
  });

  const unsubscribeHelp = useHelpStore.subscribe(({ isOpen }, { isOpen: wasOpen }) => isOpen !== wasOpen && arrange(false));

  window.addEventListener("resize", onResize);
  onResize();

  return () => {
    unsubscribe();
    unsubscribeHelp();
    window.removeEventListener("resize", onResize);
  };
}
