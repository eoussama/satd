import type { THudPart } from "@satd/hud";

import type { TCommand } from "../enums/command.enum.ts";



/**
 * @description
 * A part of what the game and SA-MP show over a screen, as the editor offers it
 */
export interface IHudOffer {

  /**
   * @description
   * The part
   */
  readonly part: THudPart;

  /**
   * @description
   * What it is called where there is room
   */
  readonly title: string;

  /**
   * @description
   * What it is called beside a switch, in a word
   */
  readonly label: string;

  /**
   * @description
   * What else people call it, for the command menu
   */
  readonly words: string;

  /**
   * @description
   * The command that shows and hides it, which says whether it shows
   */
  readonly command: TCommand;
}

/**
 * @description
 * Parts that are shown by the same program, under its name
 */
export interface IHudGroup {

  /**
   * @description
   * What shows them: the game, or SA-MP
   */
  readonly name: string;

  /**
   * @description
   * The parts, in the order they are offered
   */
  readonly offers: ReadonlyArray<IHudOffer>;
}
