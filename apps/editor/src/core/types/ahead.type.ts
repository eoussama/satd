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
   * Whether it was held down, and is told of once more for that
   */
  readonly repeat: boolean;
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
