import type { LucideIcon } from "lucide-react";
import type { JSX } from "react";

import type { TToolKind } from "../../../core/enums/tool-kind.enum.ts";
import type { IKindIconProps } from "../../../core/types/props/kind-icon.props.type.ts";

import { Box, Component, Image, Square, Type } from "lucide-react";
import { EToolKind } from "../../../core/enums/tool-kind.enum.ts";
import { cn } from "../../../core/utils/cn.ts";



/**
 * @description
 * The icon each kind of TextDraw is shown with: a letter for text, a square for a box,
 * a picture for a sprite, a solid for a model preview, and four diamonds that make one for a prefab
 */
const ICONS: Readonly<Record<TToolKind, LucideIcon>> = {
  [EToolKind.TEXT]: Type,
  [EToolKind.BOX]: Square,
  [EToolKind.SPRITE]: Image,
  [EToolKind.PREVIEW]: Box,
  [EToolKind.PREFAB]: Component,
};

/**
 * @description
 * The color of the icon of each kind, by which a kind is found at a glance wherever its icon stands
 */
const TONES: Readonly<Record<TToolKind, string>> = {
  [EToolKind.TEXT]: "text-kind-text",
  [EToolKind.BOX]: "text-kind-box",
  [EToolKind.SPRITE]: "text-kind-sprite",
  [EToolKind.PREVIEW]: "text-kind-preview",
  [EToolKind.PREFAB]: "text-kind-prefab",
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
