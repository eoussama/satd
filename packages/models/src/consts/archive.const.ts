/**
 * @description
 * The four characters an archive of San Andreas starts with.
 * The game reads them and does nothing with them, but nothing else tells an archive from any other file.
 */
export const ARCHIVE_TAG = "VER2";

/**
 * @description
 * How long the header of an archive is, in bytes: its tag, then the number of its entries, 4 bytes each
 */
export const ARCHIVE_HEADER_SIZE = 8;

/**
 * @description
 * How long an entry of the directory of an archive is, in bytes:
 * where its file starts, two lengths, then its name
 */
export const ARCHIVE_ENTRY_SIZE = 32;

/**
 * @description
 * How long a sector of an archive is, in bytes.
 * A file starts on a sector, and its place and its length are counted in sectors.
 */
export const ARCHIVE_SECTOR_SIZE = 2048;

/**
 * @description
 * How many bytes an entry keeps for the name of its file, the extension and the zero byte that ends it included
 */
export const ARCHIVE_NAME_SIZE = 24;

/**
 * @description
 * The most entries an archive is read with. The game has room for some 26,000 files over all its archives together,
 * so a directory that says it is longer than this is damaged, however long the archive is.
 */
export const MAX_ARCHIVE_ENTRIES = 131_072;
