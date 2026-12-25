/**
 * @description
 * Take a path apart into the names it is made of.
 * The names are parted by slashes or by backslashes, since a browser on Windows can give either.
 * An empty name and a single dot name nothing, and are left out: a slash in front, two in a row, or a dot folder.
 *
 * @param path - The path to take apart
 * @returns The names of the path in order, as they are written
 */
export function splitPath(path: string): Array<string> {
  return path.split(/[/\\]/).filter(name => name !== "" && name !== ".");
}

/**
 * @description
 * Give the form of a path that two paths are compared in: its names in small letters, with a slash between them.
 * Windows, which the game runs on, finds a file without regard to the case of its name,
 * so two paths that differ in nothing else are one file to the game.
 *
 * @param path - The path, with slashes or backslashes, in any letter case
 * @returns The path in small letters, with one slash between its names and none around them
 */
export function toPathKey(path: string): string {
  return splitPath(path).join("/").toLowerCase();
}
