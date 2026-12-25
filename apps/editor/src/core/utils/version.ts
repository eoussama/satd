/**
 * @description
 * Tell if something was written in a later version of a format than the one this build reads
 *
 * @param version - The version it says it is of, which is not trusted
 * @param known - The version this build reads
 * @returns True if it is of a later one, false otherwise
 */
export function isNewer(version: unknown, known: number): boolean {
  return typeof version === "number" && version > known;
}
