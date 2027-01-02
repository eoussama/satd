import type { TNullable } from "@eoussama/core";
import type { LucideIcon } from "lucide-react";
import type { Ref } from "react";



/**
 * @description
 * The props of a button of the start page that begins a project
 */
export interface IStartButtonProps {

  /**
   * @description
   * The icon of what it does
   */
  readonly icon: LucideIcon;

  /**
   * @description
   * What it does
   */
  readonly title: string;

  /**
   * @description
   * What there is to say of that
   */
  readonly note: string;

  /**
   * @description
   * The keys that do the same, or null when none do
   */
  readonly keys: TNullable<string>;

  /**
   * @description
   * Whether it is what Enter does as the page shows, and stands out for it
   */
  readonly isFirst?: boolean;

  /**
   * @description
   * What is told of its element, for the page to put the focus on it
   */
  readonly ref?: Ref<HTMLButtonElement>;

  /**
   * @description
   * Called as it is clicked
   */
  readonly onClick: () => void;
}
