import type { EWindowMessage } from "../enums/window-message.enum.ts";
import type { IProjectSummary } from "./storage.type.ts";



/**
 * @description
 * What one window of the editor sends the others, each with the kind of thing it says and what it says it of.
 * A window is told by an id it makes up as it opens, and a project by its own.
 */
export type TWindowNote
  = | { readonly kind: typeof EWindowMessage.ASK; readonly project: string; readonly from: string }
    | { readonly kind: typeof EWindowMessage.ANSWER; readonly project: string; readonly to: string; readonly isKept: boolean }
    | { readonly kind: typeof EWindowMessage.KEPT; readonly summary: IProjectSummary }
    | { readonly kind: typeof EWindowMessage.GONE; readonly project: string }
    | { readonly kind: typeof EWindowMessage.GAME };
