import { inOrder, t } from "@satd/language";



/**
 * @description
 * How many bytes a kilobyte is, as a file manager counts one
 */
const KILOBYTE = 1024;

/**
 * @description
 * Write a number of bytes the way people read one, as in "3 KB" or "4.6 MB": in megabytes with one decimal
 * from a megabyte up, in whole kilobytes from a kilobyte up, and in bytes below that
 *
 * @param bytes - How many bytes
 * @returns The size, with its unit
 */
export function formatBytes(bytes: number): string {
  if (bytes >= KILOBYTE * KILOBYTE) {
    return inOrder(`${(bytes / (KILOBYTE * KILOBYTE)).toFixed(1)} MB`);
  }

  return bytes >= KILOBYTE ? inOrder(`${Math.round(bytes / KILOBYTE)} KB`) : t("common.bytes", { count: bytes });
}

/**
 * @description
 * Count files, the way a list says it
 *
 * @param count - How many files
 * @returns The count with what is counted, as in "1 file" or "27 files"
 */
export function formatFiles(count: number): string {
  return t("common.files", { count });
}
