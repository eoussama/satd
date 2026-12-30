import type { TNullable } from "@eoussama/core";
import type { ReactNode } from "react";

import type { TCommand } from "../../enums/command.enum.ts";
import type { TTextDrawKind } from "../../enums/textdraw-kind.enum.ts";



/**
 * @description
 * Props of the ToolButton component
 */
export interface IToolButtonProps {

  /**
   * @description
   * The id of the command that takes the tool up
   */
  command: TCommand;

  /**
   * @description
   * What the tool is called in the toolbox, in a word
   */
  title: string;

  /**
   * @description
   * The kind of TextDraw it draws, or null for a tool that draws nothing. What draws can be dragged onto the canvas.
   */
  kind: TNullable<TTextDrawKind>;

  /**
   * @description
   * Whether the tool is taken up
   */
  on: boolean;

  /**
   * @description
   * The icon of the tool
   */
  children: ReactNode;
}
