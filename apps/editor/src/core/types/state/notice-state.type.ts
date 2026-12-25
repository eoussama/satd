import type { TOutlineReason } from "../../enums/outline-reason.enum.ts";



/**
 * @description
 * The state of what the stage has said once and is not to say again: the notices the user sent away.
 * They are kept in the browser, so that a notice that was sent away stays away on the next visit.
 */
export interface INoticeState {

  /**
   * @description
   * The reasons the stage shows the document in outline that the user was told and sent away
   */
  dismissed: ReadonlySet<TOutlineReason>;

  /**
   * @description
   * Send the notice of a reason away, for good. One that was sent away already tells no listener.
   *
   * @param reason - The reason the notice tells of
   */
  dismiss: (reason: TOutlineReason) => void;

  /**
   * @description
   * Take what another window of the editor has just kept of the notices that were sent away
   */
  follow: () => void;

  /**
   * @description
   * Have the browser keep which notices were sent away, in place of whatever it has
   */
  keep: () => void;
}
