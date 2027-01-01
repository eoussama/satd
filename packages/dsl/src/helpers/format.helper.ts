import type { TSheetPropertyKind } from "../enums/index.ts";
import type { TSheetScalar } from "../types/index.ts";

import { formatFloat32 } from "@satd/model";

import { SHEET_KEYWORDS } from "../consts/index.ts";
import { ESheetPropertyKind } from "../enums/index.ts";
import { formatSheetColor, isSheetColor } from "./color.helper.ts";
import { formatSheetNumber } from "./number.helper.ts";
import { formatSheetText } from "./text.helper.ts";



/**
 * @description
 * Write a value the way a printed sheet does, by what its property takes.
 * A float is the shortest decimal that reads back as the same float32, a number the shortest that reads back
 * as the same number, a color a hash and eight digits, a text is between double quotes, and a switch,
 * an alignment and a scope are their word. A font is its digit.
 * A value a sheet cannot hold is written as the number it is, which reading it back reports: a color that is
 * no whole number of 32 bits, or an alignment or a scope there is none of.
 * See "The canonical form" in docs/dsl.md.
 *
 * @param kind - What the property of the value takes
 * @param value - The value
 * @returns The value as a sheet writes it
 */
export function formatSheetValue(kind: TSheetPropertyKind, value: TSheetScalar): string {
  switch (kind) {
    case ESheetPropertyKind.PARTS:

    case ESheetPropertyKind.PROPERTIES:

    case ESheetPropertyKind.TEXT: {
      return formatSheetText(String(value));
    }

    case ESheetPropertyKind.FLOAT: {
      return formatFloat32(Number(value));
    }

    case ESheetPropertyKind.PIECE:

    case ESheetPropertyKind.GIVEN:

    case ESheetPropertyKind.SETTINGS: {
      return typeof value === "number" ? formatSheetNumber(value) : kind === ESheetPropertyKind.PIECE ? String(value) : formatSheetText(String(value));
    }

    case ESheetPropertyKind.COLOR: {
      return isSheetColor(Number(value)) ? formatSheetColor(Number(value)) : formatSheetNumber(Number(value));
    }

    case ESheetPropertyKind.NUMBER:

    case ESheetPropertyKind.FONT: {
      return formatSheetNumber(Number(value));
    }

    default: {
      const [word] = Object.entries(SHEET_KEYWORDS[kind]).find(([, meaning]) => meaning === value) ?? [];

      return word ?? formatSheetNumber(Number(value));
    }
  }
}
