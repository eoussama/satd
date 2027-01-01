import type { IToldPress } from "../shortcuts/press.helper.ts";



/**
 * @description
 * A key that was pressed before what it is for was there, as the browser told of it
 */
export interface IAheadKey {

  /**
   * @description
   * What the key is, as a browser names it
   */
  readonly key: string;

  /**
   * @description
   * Where it is on the keyboard
   */
  readonly code: string;

  /**
   * @description
   * Whether Shift was held with it
   */
  readonly shiftKey: boolean;

  /**
   * @description
   * Whether Control was held with it
   */
  readonly ctrlKey: boolean;

  /**
   * @description
   * Whether Command was held with it
   */
  readonly metaKey: boolean;

  /**
   * @description
   * Whether Alt was held with it
   */
  readonly altKey: boolean;

  /**
   * @description
   * Whether AltGr was held with it, with which many keyboards type a tilde and the brackets
   */
  readonly modifierAltGraph: boolean;

  /**
   * @description
   * Whether it was held down, and is told of once more for that
   */
  readonly repeat: boolean;
}

/**
 * @description
 * What is asked of a key press, as the browser and React tell of one
 */
export type TKeyPress = IToldPress & Pick<IAheadKey, "repeat">;

/**
 * @description
 * Tells whether a key press is a shortcut the editor has something to do for
 */
export type TTellShortcut = (press: TKeyPress) => boolean;

/**
 * @description
 * What something that is on its way has of the keys and of the pointer until it is there
 */
export interface IOnItsWay {

  /**
   * @description
   * Tells whether a key is for it while no other waits, for what has its place on the canvas already. Every key is unless given.
   */
  readonly isForIt?: (press: TKeyPress) => boolean;

  /**
   * @description
   * Tells whether a press of the pointer goes on with something else, which gives up on it. None does unless given.
   */
  readonly isElsewhere?: (press: PointerEvent) => boolean;
}

/**
 * @description
 * What was typed and pressed in the search of a picker before what it shows was loaded
 */
export interface ITypedAhead {

  /**
   * @description
   * What was typed, as it stands in the field
   */
  readonly text: string;

  /**
   * @description
   * The keys that were pressed after that and are for more than the text, in their order: those that go through what is found,
   * the one that picks what they lead to, and whatever came after that one
   */
  readonly keys: ReadonlyArray<IAheadKey>;
}
