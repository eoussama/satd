import type { Dialog } from "@base-ui/react/dialog";



/**
 * @description
 * What a dialog, or what opens beside a field, is asked to give the focus to, as Base UI takes it: something on the page, true for what it finds by itself,
 * false for nothing, or what tells one of them once it is time
 */
export type TPopupFocus = NonNullable<Dialog.Popup.Props["initialFocus"]>;

/**
 * @description
 * What something was opened or closed with, as Base UI tells of it: a pointer of one kind or the other, a key, or an empty text for neither
 */
export type TPopupWay = Parameters<Extract<TPopupFocus, (way: never) => unknown>>[0];
