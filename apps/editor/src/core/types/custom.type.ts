import type { TNullable } from "@eoussama/core";
import type { ICustomModel } from "@satd/game";



/**
 * @description
 * One of the two files of a custom model, as the project knows it. Its bytes stay in the browser, under their hash.
 */
export interface ICustomFile {

  /**
   * @description
   * What the user's file is called, with its extension
   */
  readonly name: string;

  /**
   * @description
   * How long it is, in bytes
   */
  readonly size: number;

  /**
   * @description
   * The SHA-256 of its bytes, as 64 hexadecimal digits in small letters
   */
  readonly hash: string;
}

/**
 * @description
 * A model a server hands its players, as a project knows it: the two numbers a script declares it with, and its two files.
 * It is part of the project. A project file names it, and does not hold the files.
 */
export interface ICustomEntry extends ICustomModel {

  /**
   * @description
   * The model file, which has the extension dff
   */
  readonly shape: ICustomFile;

  /**
   * @description
   * The texture dictionary, which has the extension txd
   */
  readonly textures: ICustomFile;
}

/**
 * @description
 * How a custom model of the project stands in this browser
 */
export interface ICustomStatus {

  /**
   * @description
   * The number of the model
   */
  readonly model: number;

  /**
   * @description
   * Whether this browser does not have its files, as when the project came from another one
   */
  readonly isMissing: boolean;

  /**
   * @description
   * What keeps the game from making the model, in words to show a user, or null when nothing does
   */
  readonly problem: TNullable<string>;
}

/**
 * @description
 * A file the user hands over for a custom model
 */
export interface ICustomGiven {

  /**
   * @description
   * What the file is called
   */
  readonly name: string;

  /**
   * @description
   * The file itself
   */
  readonly file: Blob;
}

/**
 * @description
 * What taking in a custom model came to
 */
export interface ICustomTaking {

  /**
   * @description
   * The model as the project is to know it, or null when it was not taken in
   */
  readonly entry: TNullable<ICustomEntry>;

  /**
   * @description
   * What is wrong, each in a sentence or two: why the model was not taken in, or what to know of one that was
   */
  readonly problems: ReadonlyArray<string>;
}
