import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { TTextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import type { IKindIconProps } from "../../../core/types/props/kind-icon.props.type.ts";

import { Box, Image, Square, Type } from "lucide-react";
import { ETextDrawKind } from "../../../core/enums/textdraw-kind.enum.ts";
import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * The icon each kind of TextDraw is shown with: a letter for text, a square for a box,
 * a picture for a sprite and a solid for a model preview
 */
const ICONS: Readonly<Record<TTextDrawKind, LucideIcon>> = {
  [ETextDrawKind.TEXT]: Type,
  [ETextDrawKind.BOX]: Square,
  [ETextDrawKind.SPRITE]: Image,
  [ETextDrawKind.PREVIEW]: Box,
};

/**
 * @description
 * The color of the icon of each kind, by which a kind is found at a glance wherever its icon stands
 */
const TONES: Readonly<Record<TTextDrawKind, string>> = {
  [ETextDrawKind.TEXT]: "text-kind-text",
  [ETextDrawKind.BOX]: "text-kind-box",
  [ETextDrawKind.SPRITE]: "text-kind-sprite",
  [ETextDrawKind.PREVIEW]: "text-kind-preview",
};

/**
 * @description
 * The icon of a kind of TextDraw, in the color of the kind, unless its classes give it another, as one on a button that is filled has.
 * It is decoration: what it stands beside says the kind in words.
 *
 * @param props - The kind icon props
 * @returns The rendered icon
 */
function KindIcon(props: IKindIconProps): JSX.Element {
  const { kind, className } = props;
  const Icon = ICONS[kind];

  return <Icon aria-hidden="true" data-kind={kind} className={cn(TONES[kind], className)} />;
}

export default KindIcon;
