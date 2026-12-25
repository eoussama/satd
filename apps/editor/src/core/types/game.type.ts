import type { TNullable } from "@eoussama/core";
import type { TFontDictionaryKind } from "@satd/assets";
import type { IFontData, TFontSheet } from "@satd/fonts";
import type { ICustomModel, IGamePart, IGameProblem, ILibraryFile, ILibraryTexture } from "@satd/game";
import type { IPreviewCommand, ISpriteName, TButton } from "@satd/layout";
import type { IPicture, ISheet, ISpritePicture } from "@satd/raster";

import type { TArchiveReach } from "../enums/archive-reach.enum.ts";
import type { TGameReading } from "../enums/game-reading.enum.ts";
import type { ICustomEntry, ICustomGiven, ICustomStatus, ICustomTaking } from "./custom.type.ts";
import type { IModelNames, IPreviewAnswer } from "./preview.type.ts";



/**
 * @description
 * A file as the browser hands it over, under the path it has in what the user picked.
 * Nothing of it is read until it is asked for, so a listing of a whole folder costs nothing.
 */
export interface IListedFile {

  /**
   * @description
   * The path of the file from what the user picked, the name of a picked folder included, or its name alone
   */
  readonly path: string;

  /**
   * @description
   * The file itself, which the browser reads from the user's disk when its bytes are asked for
   */
  readonly file: Blob;
}

/**
 * @description
 * What tells a file that is kept of the game from any other, without its bytes
 */
export interface IKeptFile {

  /**
   * @description
   * Its place in the game's folder: its path from the folder in small letters, with a slash between its names
   */
  readonly path: string;

  /**
   * @description
   * Its path from the game's folder with its name as the user's file writes it, capitals included.
   * A sprite library is offered under the name its file has.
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
 * What the browser keeps of the game beside its files: which files it keeps, and what was told of them as they were read.
 * It is what a later visit starts from, without reading a file it does not need yet.
 */
export interface IGameIndex {

  /**
   * @description
   * The version of the format the index is in
   */
  readonly version: 1;

  /**
   * @description
   * What the game's folder was called in what the user picked: the path to it there, which is empty when the user
   * picked the folder itself and the browser did not say its name, or null when the files were handed over on their own
   */
  readonly root: TNullable<string>;

  /**
   * @description
   * When the files were read from the user's disk, in milliseconds since the first of January 1970
   */
  readonly readAt: number;

  /**
   * @description
   * The files that are kept, each by its place in the game's folder
   */
  readonly files: ReadonlyArray<IKeptFile>;

  /**
   * @description
   * The archives of models the folder had when it was read, each by its path from the game's folder. They are not kept.
   * It is null in an index that was made before the editor looked for them.
   */
  readonly archives: TNullable<ReadonlyArray<string>>;

  /**
   * @description
   * What was wrong with the sprite libraries and the definition files as they were read, which is told again on a later visit
   * without reading them again
   */
  readonly problems: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * What the editor knows of the user's game once files of it were read: what it has of each thing the editor reads,
 * what is wrong with any of it, and what text is laid out with from now on.
 * It is plain data, which crosses from the worker that reads the files to the page as it is.
 */
export interface IGameReport {

  /**
   * @description
   * What the game's folder was called in what the user picked, as the index has it
   */
  readonly root: TNullable<string>;

  /**
   * @description
   * When the files were read from the user's disk, in milliseconds since the first of January 1970
   */
  readonly readAt: number;

  /**
   * @description
   * Each thing the editor reads of a game folder, in the order it needs them, with the files that were found of it,
   * the files that are missing and what the editor does without them. An archive the folder had counts as found
   * when it is out of reach, too.
   */
  readonly parts: ReadonlyArray<IGamePart>;

  /**
   * @description
   * What is wrong or odd with the files that were read, each with the file it is about
   */
  readonly problems: ReadonlyArray<IGameProblem>;

  /**
   * @description
   * The widths of the glyphs as the user's own data/fonts.dat gives them, or null when the file is missing
   * or is not one the game could use
   */
  readonly data: TNullable<IFontData>;

  /**
   * @description
   * Whether the widths are the stock ones, those of an unmodified game
   */
  readonly isStock: boolean;

  /**
   * @description
   * What the user's models/fonts.txd is next to the stock one, or null when it is missing or cannot be read
   */
  readonly sheets: TNullable<TFontDictionaryKind>;

  /**
   * @description
   * The sprite libraries the folder has, each under the name a sprite reaches it by, in the order of their names
   */
  readonly libraries: ReadonlyArray<ILibraryFile>;

  /**
   * @description
   * Whether the archives of models can be read now
   */
  readonly archives: TArchiveReach;

  /**
   * @description
   * How many files are known of the game
   */
  readonly files: number;

  /**
   * @description
   * How many bytes they are together
   */
  readonly bytes: number;

  /**
   * @description
   * Why the browser does not keep the files, in words to show a user, or null when it keeps them.
   * Files it does not keep are known until the window is closed, and are asked for again after that.
   */
  readonly unkept: TNullable<string>;
}

/**
 * @description
 * How far the reading of a game folder is
 */
export interface IGameProgress {

  /**
   * @description
   * How many files were read so far
   */
  readonly done: number;

  /**
   * @description
   * How many files there are to read
   */
  readonly total: number;

  /**
   * @description
   * The place of the file being read, or null while none is: before the first, and while what was read is being kept
   */
  readonly path: TNullable<string>;
}

/**
 * @description
 * What reading a listing of files gives
 */
export interface IGameRead {

  /**
   * @description
   * What is known of the game now, or null when the listing held nothing the editor reads, or nothing the game could,
   * which leaves what was known as it was
   */
  readonly report: TNullable<IGameReport>;

  /**
   * @description
   * What is wrong with the first of the files when the listing had some the editor reads and the game could read none of them, or null
   */
  readonly refused: TNullable<string>;

  /**
   * @description
   * The files that were kept and that the folder now holds with other bytes, each by its place in the game's folder.
   * It is empty unless the folder was read again over what was kept.
   */
  readonly changed: ReadonlyArray<string>;

  /**
   * @description
   * The files that were not kept before and were taken in beside the ones that were, each by its place in the game's folder.
   * It is empty unless the folder was read again over what was kept.
   */
  readonly added: ReadonlyArray<string>;
}

/**
 * @description
 * The textures a screen needs that are asked of the game: each thing once
 */
export interface ITextureNeeds {

  /**
   * @description
   * The font sheets
   */
  readonly sheets: ReadonlyArray<TFontSheet>;

  /**
   * @description
   * The textures of sprites, each with its library
   */
  readonly sprites: ReadonlyArray<ISpriteName>;

  /**
   * @description
   * The buttons the game has a picture of
   */
  readonly buttons: ReadonlyArray<TButton>;
}

/**
 * @description
 * The textures that were read of the game for what was asked, as plain lists that cross from the worker to the page.
 * What could not be read is not among them, and comes back as a problem.
 */
export interface ITextureBundle {

  /**
   * @description
   * The font sheets, each under its name
   */
  readonly sheets: ReadonlyArray<readonly [name: TFontSheet, sheet: ISheet]>;

  /**
   * @description
   * The textures of sprites, each under the key a paint looks it up by
   */
  readonly sprites: ReadonlyArray<readonly [key: string, picture: ISpritePicture]>;

  /**
   * @description
   * The pictures of buttons, each under its button
   */
  readonly buttons: ReadonlyArray<readonly [button: TButton, picture: IPicture]>;

  /**
   * @description
   * What could not be read, and why
   */
  readonly problems: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * What a sprite library holds, for a user to pick a texture from
 */
export interface ILibraryListing {

  /**
   * @description
   * The textures a sprite can take from the library, in the order its file holds them. It is empty if the library could not be read.
   */
  readonly textures: ReadonlyArray<ILibraryTexture>;

  /**
   * @description
   * What kept the library from being read, if anything did
   */
  readonly problems: ReadonlyArray<IGameProblem>;
}

/**
 * @description
 * A small version of a texture, for a list of textures to show
 */
export interface IThumbnail {

  /**
   * @description
   * How many pixels wide the small version is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall the small version is
   */
  readonly height: number;

  /**
   * @description
   * Its pixels row by row from the top left, 4 bytes each: red, green, blue and alpha, the color not multiplied by the alpha
   */
  readonly pixels: Uint8ClampedArray<ArrayBuffer>;
}

/**
 * @description
 * How much is known of the game
 */
export interface IGameTally {

  /**
   * @description
   * How many files are known of the game
   */
  readonly files: number;

  /**
   * @description
   * How many bytes they are together
   */
  readonly bytes: number;
}

/**
 * @description
 * What reads the user's game and answers for it: the one place its files, and what is made of them, are held.
 * It runs in a worker, so that nothing it reads or decodes holds the page up.
 */
export interface IGameService {

  /**
   * @description
   * Read a listing of files the user handed over, and keep what the editor reads of it in the browser.
   * A listing that holds nothing the editor reads changes nothing.
   *
   * @param files - The files of the listing
   * @param reading - Whether they take the place of what was kept, or are held against it
   * @param onProgress - Told how far the reading is, as it goes
   * @returns A promise that settles with what is known of the game now, and what had changed or is new
   */
  readonly read: (files: ReadonlyArray<IListedFile>, reading: TGameReading, onProgress: (progress: IGameProgress) => void) => Promise<IGameRead>;

  /**
   * @description
   * Take the way to the archives of the game from a listing of the folder that was read before, on an earlier visit.
   * Nothing of the listing is read, and nothing that is kept changes.
   *
   * @param files - The files of the listing
   * @returns A promise that settles with what is known of the game now, or with null when the listing has no archive
   * or nothing is known of the game
   */
  readonly attach: (files: ReadonlyArray<IListedFile>) => Promise<TNullable<IGameReport>>;

  /**
   * @description
   * Start from what the browser kept of the game on an earlier visit, with no folder. Only what is needed at once is read.
   *
   * @returns A promise that settles with what is known of the game, or with null when the browser keeps nothing of it
   */
  readonly restore: () => Promise<TNullable<IGameReport>>;

  /**
   * @description
   * Forget the game: take its files out of the browser, and let go of everything that was made of them
   *
   * @returns A promise that settles once nothing is known of the game
   */
  readonly forget: () => Promise<void>;

  /**
   * @description
   * Read textures a screen needs. A file is read once and a texture is decoded when it is asked for.
   *
   * @param needs - The sheets, the sprites and the buttons to read
   * @returns A promise that settles with the ones that could be read, and why the others could not
   */
  readonly textures: (needs: ITextureNeeds) => Promise<ITextureBundle>;

  /**
   * @description
   * Render the model preview of a TextDraw. What its model is made from is read the first time a preview shows the model.
   *
   * @param command - The command of the display list that paints the preview
   * @returns A promise that settles with the picture, or why there is none
   */
  readonly preview: (command: IPreviewCommand) => Promise<IPreviewAnswer>;

  /**
   * @description
   * Render a small picture of a model for a list to show, and hold on to nothing that was read for it
   *
   * @param command - What the picture is made of, as the command that would paint it as a preview
   * @param size - The longest side the picture may have, in pixels
   * @returns A promise that settles with the picture, or with null if the model cannot be shown
   */
  readonly portrait: (command: IPreviewCommand, size: number) => Promise<TNullable<IThumbnail>>;

  /**
   * @description
   * Keep in the browser what was read of the game for the models and the sprites the document uses, beside what is kept already,
   * and let go of what was read for any other model, as when a user looks through many to pick one
   *
   * @param models - The numbers of the models the document shows
   * @param libraries - The names of the libraries its sprites name
   * @returns A promise that settles with null, or with why the browser could not keep it, in words to show a user
   */
  readonly keep: (models: ReadonlyArray<number>, libraries: ReadonlyArray<string>) => Promise<TNullable<string>>;

  /**
   * @description
   * Tell which of the files the browser keeps for models are of none that is used. The files the game folder was read for,
   * such as the fonts and the sprite libraries, are not looked at, and neither is what every model goes by.
   *
   * @param models - The numbers of every model that is used
   * @param libraries - The names of every sprite library that is used
   * @returns A promise that settles with the files, or with null when it cannot be told which model a file is of
   */
  readonly unused: (models: ReadonlyArray<number>, libraries: ReadonlyArray<string>) => Promise<TNullable<ReadonlyArray<IKeptFile>>>;

  /**
   * @description
   * Take files of the game out of the browser. One that is needed again is read from the game folder again.
   *
   * @param paths - The places of the files in the game's folder
   * @returns A promise that settles with how much is known of the game then, or rejects when the browser did not let go of them
   */
  readonly drop: (paths: ReadonlyArray<string>) => Promise<IGameTally>;

  /**
   * @description
   * Take the custom models of a project as the ones there are, in place of those of another. Their files are read
   * from where the browser keeps them. They are drawn from then on, and their dictionaries are libraries a sprite can name.
   *
   * @param entries - The custom models, as the project names them
   * @returns A promise that settles with how each stands in this browser, in the order they were given
   */
  readonly customs: (entries: ReadonlyArray<ICustomEntry>) => Promise<ReadonlyArray<ICustomStatus>>;

  /**
   * @description
   * Check the two files of a custom model the way the game reads them, take the model in, and keep the files in the browser.
   * Files the game would refuse change nothing, and neither do two numbers the client makes no model of.
   *
   * @param custom - The number of the model, and that of the model it is based on
   * @param shape - Its model file
   * @param textures - Its texture dictionary
   * @returns A promise that settles with the model as the project is to name it, or with what is wrong
   */
  readonly takeCustom: (custom: ICustomModel, shape: ICustomGiven, textures: ICustomGiven) => Promise<ICustomTaking>;

  /**
   * @description
   * Read what the definition files of the game call its models
   *
   * @returns A promise that settles with the numbers and the names, none when nothing is known of the game
   */
  readonly names: () => Promise<IModelNames>;

  /**
   * @description
   * Read what a sprite library holds, with nothing decoded
   *
   * @param library - The library, which is what a sprite writes before its colon
   * @returns A promise that settles with its textures, each by its name and its size
   */
  readonly library: (library: string) => Promise<ILibraryListing>;

  /**
   * @description
   * Make a small version of a texture of a sprite library
   *
   * @param library - The library, which is what a sprite writes before its colon
   * @param texture - The texture, which is what a sprite writes after its colon
   * @param size - The longest side the small version may have, in pixels
   * @returns A promise that settles with the small version, or with null if the texture could not be read
   */
  readonly thumbnail: (library: string, texture: string, size: number) => Promise<TNullable<IThumbnail>>;
}
