import type { JSX } from "react";



/**
 * @description
 * Props of the StageNote component
 */
export interface IStageNoteProps {

  /**
   * @description
   * What the note is about, which a screen reader calls it
   */
  label: string;

  /**
   * @description
   * What tells it from the other notes for whoever looks for it on the page
   */
  slot: string;

  /**
   * @description
   * The picture it begins with
   */
  icon: JSX.Element;

  /**
   * @description
   * What it says, as one sentence
   */
  text: string;

  /**
   * @description
   * What is done about it, on its button
   */
  action: string;

  /**
   * @description
   * What sending it away leaves, for the tooltip of the cross
   */
  leave: string;

  /**
   * @description
   * Called to do something about it
   */
  onAct: () => void;

  /**
   * @description
   * Called to send it away
   */
  onDismiss: () => void;
}
