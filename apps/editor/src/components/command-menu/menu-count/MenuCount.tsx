import type { JSX } from "react";

import type { IMenuCountProps } from "../../../core/types/props/menu-count.props.type.ts";

import { useEffect, useState } from "react";
import { MENU_SAY_DELAY } from "../../../core/consts/menu.const.ts";



/**
 * @description
 * Tells whoever does not see the command menu how much there is for what is typed, or that there is nothing.
 * It waits for the typing to rest, so that it does not talk over the letters.
 *
 * @param props - The menu count props
 * @returns The rendered message, which nobody sees
 */
function MenuCount(props: IMenuCountProps): JSX.Element {
  const { message } = props;
  const [said, setSaid] = useState("");

  useEffect(() => {
    const timer = setTimeout(setSaid, MENU_SAY_DELAY, message);

    return () => clearTimeout(timer);
  }, [message]);

  return <p aria-live="polite" className="sr-only">{said}</p>;
}

export default MenuCount;
