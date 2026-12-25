/**
 * @description
 * The values a format reads from a line, one for each letter of the format:
 * a text for the letter s, and a number for any other
 */
export type TScanned<TFormat extends string> = TFormat extends `${infer TKind}${infer TRest}`
  ? [TKind extends "s" ? string : number, ...TScanned<TRest>]
  : [];
