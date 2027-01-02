/**
 * @description
 * Error returned when a file cannot be read as a picture, which its message says why
 */
export class PictureError extends Error {
  override name = "PictureError";
}
