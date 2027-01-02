import type { RefObject } from "react";

import { useRef, useState } from "react";



/**
 * @description
 * What a row of a list needs to have its name typed over in place
 */
export interface IRenaming {

  /**
   * @description
   * Whether the field shows in the place of the name
   */
  readonly isRenaming: boolean;

  /**
   * @description
   * Shows the field
   */
  readonly begin: () => void;

  /**
   * @description
   * Ends it, as the field tells it to
   */
  readonly onClose: (text: string, isLeft: boolean) => void;

  /**
   * @description
   * The ref of the button the keys go back to, unless the field was left for something else
   */
  readonly menuRef: RefObject<HTMLButtonElement | null>;
}

/**
 * @description
 * Have the name of something in a list typed over in place, which is asked for in the menu of its row
 *
 * @param rename - Gives it what was typed, or nothing for the name it has
 * @returns What the row goes by
 */
export function useRenaming(rename: (text: string) => void): IRenaming {
  const menuRef = useRef<HTMLButtonElement>(null);
  const [isRenaming, setIsRenaming] = useState(false);

  return {
    isRenaming,
    begin: () => setIsRenaming(true),
    onClose: (text, isLeft) => {
      setIsRenaming(false);
      rename(text);

      if (!isLeft) {
        menuRef.current?.focus();
      }
    },
    menuRef,
  };
}
