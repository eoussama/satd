import type { TNullable } from "@eoussama/core";
import type { IDocument, IPiece, TColor, TPieceKind, TPieceNumberSetting, TPieceSetting, TPieceValue } from "@satd/model";
import type { TPieceGroup } from "@satd/prefab";

import type { TShared } from "../properties/mixed.helper.ts";
import type { INumberLimits } from "../types/number.type.ts";
import type { IPieceField } from "../types/piece-field.type.ts";
import type { IColorGoal, ITakenColor } from "../types/sample.type.ts";

import { EPieceKind, EPieceSetting, EPieceText, EPieceValue } from "@satd/model";
import { withPieceValue } from "@satd/piece";
import { isPiece } from "@satd/prefab";
import { tidy } from "@satd/snap";
import { useDocumentStore } from "../../state/document.state.ts";
import { PIECE_CHOICE_TITLES, PIECE_FIELDS } from "../consts/piece-fields.const.ts";
