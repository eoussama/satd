import type { IListedFile } from "../core/types/game.type.ts";



/**
 * @description
 * Make the listing a browser gives of a folder that holds some files, as a user who picked the folder hands it over
 *
 * @param files - The bytes of each file, by its path from the folder
 * @param folder - What the folder is called, which stands before the path of each file. With no name the files are listed by their paths alone.
 * @returns The files of the listing
 */
export function toListing(files: ReadonlyMap<string, Uint8Array<ArrayBuffer>>, folder: string = "GTA San Andreas"): Array<IListedFile> {
  return Array.from(files, ([path, bytes]) => ({ path: folder === "" ? path : `${folder}/${path}`, file: new Blob([bytes]) }));
}
