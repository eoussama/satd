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

  /**
   * @description
   * Whether the picker that opens gives several files
   */
  multiple?: boolean;
}

/**
 * @description
 * What the installed editor is launched with, where a browser hands a launch to the page
 */
interface ILaunchParams {

  /**
   * @description
   * The files the editor was launched for, as when a file is opened with it from the system, each with what reads it
   */
  readonly files?: ReadonlyArray<FileSystemHandle>;

  /**
   * @description
   * Where the link leads that the editor was launched for
   */
  readonly targetURL?: string | null;
}

/**
 * @description
 * What hands the page each launch of the installed editor, where a browser has the Launch Handler API
 */
interface ILaunchQueue {

  /**
   * @description
   * Set what is told of each launch: of the ones that came before it was set, and of every one from then on
   */
  setConsumer: (consumer: (launch: ILaunchParams) => void) => void;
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
 * What the directory picker is told, where a browser has the File System Access API
 */
interface IDirectoryPickerOptions {

  /**
   * @description
   * What the picker remembers the folder it was last opened on under, so that it opens there again
   */
  id?: string;

  /**
   * @description
   * Whether the folder is only read, or written to as well
   */
  mode?: "read" | "readwrite";
}

/**
 * @description
 * What a handle of a file or a folder holds beside what every browser gives of it
 */
interface FileSystemHandle {

  /**
   * @description
   * Tell whether the page may use the file or the folder now, without asking the user, where a browser has the File System Access API
   */
  queryPermission?: (options?: { mode?: "read" | "readwrite" }) => Promise<PermissionState>;

  /**
   * @description
   * Ask the user to let the page use the file or the folder again, where a browser has the File System Access API.
   * It has to be asked while the user is clicking or pressing something.
   */
  requestPermission?: (options?: { mode?: "read" | "readwrite" }) => Promise<PermissionState>;
}

/**
 * @description
 * What the page holds beside what every page does
 */
interface Window {

  /**
   * @description
   * Ask the user for a folder, where a browser has the File System Access API
   */
  showDirectoryPicker?: (options?: IDirectoryPickerOptions) => Promise<FileSystemDirectoryHandle>;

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
   * The launches of the installed editor, where a browser has the Launch Handler API
   */
  launchQueue?: ILaunchQueue;

  /**
   * @description
   * The stores of the editor, in the build made for the end-to-end tests and in no other
   */
  __SATD__?: import("./core/types/e2e.type.ts").IE2eHook;
}
