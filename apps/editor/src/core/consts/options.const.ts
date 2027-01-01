import type { TFont, TScope } from "@satd/model";

import type { ISelectOption } from "../types/props/select-property.props.type.ts";

import { t } from "@satd/language";
import { EFont, EScope, isTextFont } from "@satd/model";
import { FONT_TITLES } from "./fields.const.ts";
import { SCOPE_TITLES } from "./scope.const.ts";



/**
 * @description
 * The scopes a TextDraw can be given, in the order they are offered
 */
export const SCOPE_OPTIONS: ReadonlyArray<ISelectOption<TScope>> = [EScope.GLOBAL, EScope.PLAYER].map(scope => ({ value: scope, label: SCOPE_TITLES[scope] }));

/**
 * @description
 * The fonts a TextDraw can be given, which are also its kind: the four that draw text, by the number a script passes
 * and the name open.mp gives each, then the two that draw a picture, a sprite and a model preview
 */
export const FONT_OPTIONS: ReadonlyArray<ISelectOption<TFont>> = Object.values(EFont).map(font => ({
  value: font,
  label: `${font} · ${FONT_TITLES[font]}`,
  group: isTextFont(font) ? t("options.text") : t("options.picture"),
}));
