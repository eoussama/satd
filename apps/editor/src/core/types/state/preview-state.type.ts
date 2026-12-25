import type { IPreviewNote } from "../preview.type.ts";



/**
 * @description
 * The state of the model previews of the document: what each came to, besides its picture. The pictures are held apart
 * from the stores, with the other textures the canvas is painted with.
 */
export interface IPreviewState {

  /**
   * @description
   * What there is to say of each preview that was rendered, or could not be, by the id of its TextDraw.
   * A preview that is still being rendered for the first time is not there.
   */
  notes: ReadonlyMap<string, IPreviewNote>;

  /**
   * @description
   * Take what a preview came to
   *
   * @param id - The id of its TextDraw
   * @param note - What there is to say of it
   */
  note: (id: string, note: IPreviewNote) => void;

  /**
   * @description
   * Let go of what is said of previews: those of TextDraws that are gone, or that are to be rendered anew
   *
   * @param ids - The ids of their TextDraws
   */
  forget: (ids: ReadonlyArray<string>) => void;
}
