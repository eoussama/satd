import { ENGINE_PART, GUIDE_PART, LINK_PART, WRITER_PART } from "../consts/part.const.ts";



/**
 * @description
 * Load what makes the texts that can be copied: the Pawn code, the text of the document, the link to it and the guide for AI chats.
 * It is called as something that offers to copy them opens, so that they are made in the very click that asks for one,
 * which is the only moment Safari surely lets a page write to the clipboard in. What cannot be loaded is asked for again by that click, which says so.
 */
export function readyCopies(): void {
  for (const part of [WRITER_PART, ENGINE_PART, GUIDE_PART, LINK_PART]) {
    void part.load();
  }
}
