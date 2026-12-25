/**
 * @description
 * The editor's version, as the workspace's manifest has it, set when the app is built
 */
declare const __APP_VERSION__: string;

/**
 * @description
 * What a file picker is told of the files it offers, where a browser has the File System Access API
 */
interface IFilePickerOptions {

  /**
   * @description
   * The kinds of file the picker offers, each with what it is called and the extensions it has by type
   */
  types?: ReadonlyArray<{ description: string; accept: Record<string, ReadonlyArray<string>> }>;

  /**
   * @description
   * What the picker that saves proposes to call the file
   */
  suggestedName?: string;
}

/**
 * @description
 * What an item dragged onto the page holds beside what every browser gives of it
 */
interface DataTransferItem {

  /**
   * @description
   * Get what writes back to the file that is dragged, where a browser has the File System Access API
   */
  getAsFileSystemHandle?: () => Promise<FileSystemHandle | null>;
}

/**
 * @description
 * What the page holds beside what every page does
 */
interface Window {

  /**
   * @description
   * Ask the user for a file to open, where a browser has the File System Access API
   */
  showOpenFilePicker?: (options?: IFilePickerOptions) => Promise<Array<FileSystemFileHandle>>;

  /**
   * @description
   * Ask the user where to save a file, where a browser has the File System Access API
   */
  showSaveFilePicker?: (options?: IFilePickerOptions) => Promise<FileSystemFileHandle>;

  /**
   * @description
   * The stores of the editor, in the build made for the end-to-end tests and in no other
   */
  __SATD__?: import("./core/types/e2e.type.ts").IE2eHook;
}
