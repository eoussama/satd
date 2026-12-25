/**
 * @description
 * Something a part of whose bytes can be read without reading the rest, such as a file the user handed over.
 * An archive of models is close to a gigabyte, so it is never read whole.
 */
export interface IByteSource {

  /**
   * @description
   * How long it is, in bytes
   */
  readonly size: number;

  /**
   * @description
   * Read a part of it: as many bytes as the second number says, from the place the first number gives
   */
  readonly read: (offset: number, length: number) => Promise<Uint8Array>;
}
