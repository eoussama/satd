import type { TLook } from "../../enums/look.enum.ts";



/**
 * @description
 * The state of the look of the editor, for what draws by itself and has to draw again when it changes, as the canvas does.
 * What the style sheet colors needs nothing of it. The page has the look by the time the store says so.
 */
export interface ILookState {

  /**
   * @description
   * The look the page has now
   */
  look: TLook;

  /**
   * @description
   * Take the look the page was given. The one it had tells no listener.
   *
   * @param look - The look
   */
  take: (look: TLook) => void;
}
