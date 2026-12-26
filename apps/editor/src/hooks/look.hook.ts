import { useEffect } from "react";

import { watchLook } from "../core/look/look.helper.ts";



/**
 * @description
 * Have the editor look the way the settings ask for, for as long as it shows: dark, light, or as the system is.
 * It is used once, at the top of the editor. The page has the right look before that, which index.html gives it.
 */
export function useLook(): void {
  useEffect(() => watchLook(), []);
}
