/**
 * @description
 * What a project uses of what the browser keeps beside the projects
 */
export interface IUses {

  /**
   * @description
   * The numbers of the models its previews show, as the game reads them
   */
  readonly models: ReadonlySet<number>;

  /**
   * @description
   * The names of the libraries its sprites name
   */
  readonly libraries: ReadonlySet<string>;

  /**
   * @description
   * The hashes of the files of its custom models
   */
  readonly customs: ReadonlySet<string>;
}

/**
 * @description
 * How much of something the browser keeps
 */
export interface ITally {

  /**
   * @description
   * How many there are
   */
  readonly count: number;

  /**
   * @description
   * How many bytes they are together
   */
  readonly bytes: number;
}

/**
 * @description
 * What the browser keeps that nothing uses anymore, by what takes each out of it
 */
export interface IUnused {

  /**
   * @description
   * The places in the game's folder of the files that were read for models no project shows
   */
  readonly models: ReadonlyArray<string>;

  /**
   * @description
   * The hashes of the files of custom models no project has
   */
  readonly customs: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the projects that are gone and whose picture is still kept
   */
  readonly pictures: ReadonlyArray<string>;

  /**
   * @description
   * The ids of the projects that are gone and that are still tied to a file
   */
  readonly ties: ReadonlyArray<string>;

  /**
   * @description
   * How much all of it is
   */
  readonly tally: ITally;
}

/**
 * @description
 * What the browser keeps of the editor's, and how much each thing takes
 */
export interface IStorageSurvey {

  /**
   * @description
   * The projects
   */
  readonly projects: ITally;

  /**
   * @description
   * The files the game folder was read for: the fonts, the sprite libraries, and what tells of the models
   */
  readonly game: ITally;

  /**
   * @description
   * The files that were taken out of the game's archives for the models projects show
   */
  readonly models: ITally;

  /**
   * @description
   * The files of custom models
   */
  readonly customs: ITally;

  /**
   * @description
   * The pictures behind projects
   */
  readonly pictures: ITally;

  /**
   * @description
   * What of all that nothing uses. It is nothing while a project cannot be read, since that one may use it.
   */
  readonly unused: IUnused;
}
