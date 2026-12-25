/*
 * Stand-ins for what a browser hands a page of a folder, built from the files a test gives:
 * the handle a directory picker gives, the files a folder input gives, and what a drop tells of.
 * The test environment has none of them, and no folder to pick.
 */

/**
 * @description
 * The files of a folder for a test: the bytes of each, by its path from the folder, with a slash between its names
 */
export type TFolderFiles = ReadonlyMap<string, Uint8Array<ArrayBuffer>>;

/**
 * @description
 * A folder as a tree: each name right under it, with the bytes of a file or the tree of a folder
 */
interface ITree {
  [name: string]: Uint8Array<ArrayBuffer> | ITree;
}

/**
 * @description
 * Put the files of a folder in a tree, by the names of their paths
 *
 * @param files - The files, each by its path from the folder
 * @returns The tree of the folder
 */
function toTree(files: TFolderFiles): ITree {
  const tree: ITree = {};

  for (const [path, bytes] of files) {
    const names = path.split("/");
    const last = names.pop() ?? "";
    let folder = tree;

    for (const name of names) {
      const next = folder[name];
      const inner: ITree = next === undefined || next instanceof Uint8Array ? {} : next;

      folder[name] = inner;
      folder = inner;
    }

    folder[last] = bytes;
  }

  return tree;
}

/**
 * @description
 * Make the files a folder input gives when a folder is picked: every file under the folder,
 * each with its path from where the folder lies, the name of the folder first
 *
 * @param files - The files of the folder, each by its path from it
 * @param folder - What the folder is called
 * @returns The files of the input
 */
export function createInputFiles(files: TFolderFiles, folder: string = "GTA San Andreas"): Array<File> {
  return Array.from(files, ([path, bytes]) => {
    const file = new File([bytes], path.slice(path.lastIndexOf("/") + 1));

    Object.defineProperty(file, "webkitRelativePath", { value: `${folder}/${path}` });

    return file;
  });
}

/**
 * @description
 * A stand-in for the handle a directory picker gives of a folder. What it does is its class's and not its own,
 * so that a browser's storage takes a copy of it as it takes a copy of a real one: its kind and its name.
 */
class FakeFolderHandle {
  /**
   * @description
   * What tells the handle of a folder from that of a file
   */
  readonly kind = "directory";

  /**
   * @description
   * What the folder is called
   */
  readonly name: string;

  /**
   * @description
   * Gives the tree of the folder, which a copy of the handle does not have
   */
  readonly #read: () => ITree;

  /**
   * @description
   * Create the handle of a folder of a tree
   *
   * @param name - What the folder is called
   * @param tree - The tree of the folder
   */
  constructor(name: string, tree: ITree) {
    this.name = name;
    this.#read = () => tree;
  }

  /**
   * @description
   * List what lies right under the folder: each name, with the handle of the file or of the folder it names
   *
   * @returns What goes through them, one after the other
   * @yields A name and its handle
   */
  async* entries(): AsyncGenerator<[string, unknown]> {
    for (const [inner, held] of Object.entries(this.#read())) {
      yield [inner, held instanceof Uint8Array ? { kind: "file", name: inner, getFile: async () => new File([held], inner) } : new FakeFolderHandle(inner, held)];
    }
  }
}

/**
 * @description
 * Make the handle a directory picker gives of a folder, which lists what lies under it and hands over each file
 *
 * @param files - The files of the folder, each by its path from it
 * @param name - What the folder is called
 * @returns The handle of the folder
 */
export function createFolderHandle(files: TFolderFiles, name: string = "GTA San Andreas"): FileSystemDirectoryHandle {
  return new FakeFolderHandle(name, toTree(files)) as unknown as FileSystemDirectoryHandle;
}

/**
 * @description
 * Make what a drop tells of when a folder is dropped on the page, or files on their own.
 * A dropped folder is handed over a few entries at a time, as a browser does.
 *
 * @param files - The files, each by its path from the folder, or by its name when it is dropped on its own
 * @param folder - What the dropped folder is called, or null when the files are dropped on their own
 * @param handle - The handle the browser gives of what was dropped, none in a browser that gives none
 * @returns What the drop tells of
 */
export function createDrop(files: TFolderFiles, folder: string | null = "GTA San Andreas", handle: FileSystemHandle | null = null): DataTransfer {
  /**
   * @description
   * Make the entry of a file or of a folder of the tree
   *
   * @param held - The bytes of the file, or the tree of the folder
   * @param name - What it is called
   * @param path - Its path from what was dropped, with a slash first
   * @returns Its entry
   */
  const toEntry = (held: Uint8Array<ArrayBuffer> | ITree, name: string, path: string): FileSystemEntry => {
    if (held instanceof Uint8Array) {
      return { isFile: true, isDirectory: false, name, fullPath: path, file: (resolve: (file: File) => void) => resolve(new File([held], name)) } as unknown as FileSystemEntry;
    }

    return {
      isFile: false,
      isDirectory: true,
      name,
      fullPath: path,
      createReader: () => {
        const left = Object.entries(held).map(([inner, below]) => toEntry(below, inner, `${path}/${inner}`));

        // Two entries at a time, and none once all were handed over.
        return { readEntries: (resolve: (entries: Array<FileSystemEntry>) => void) => resolve(left.splice(0, 2)) };
      },
    } as unknown as FileSystemEntry;
  };

  const tree = toTree(files);
  const entries = folder === null ? Object.entries(tree).map(([name, held]) => toEntry(held, name, `/${name}`)) : [toEntry(tree, folder, `/${folder}`)];

  return {
    types: ["Files"],
    items: entries.map(entry => ({ kind: "file", webkitGetAsEntry: () => entry, ...handle === null ? {} : { getAsFileSystemHandle: async () => handle } })),
    files: folder === null ? Array.from(files, ([path, bytes]) => new File([bytes], path)) : [new File([], folder)],
  } as unknown as DataTransfer;
}
