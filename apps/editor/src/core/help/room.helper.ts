import { useHelpStore } from "../../state/help.state.ts";
import { HELP_BESIDE_WIDTH, HELP_WIDTH } from "../consts/help-panel.const.ts";



/**
 * @description
 * Tell how much room the help takes from the stage: as much as it is wide while it is open beside it, and nothing where it lies over it
 *
 * @returns How much, in CSS pixels
 */
export function getHelpRoom(): number {
  return useHelpStore.getState().isOpen && window.innerWidth >= HELP_BESIDE_WIDTH ? HELP_WIDTH : 0;
}
