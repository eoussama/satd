import type { TNullable } from "@eoussama/core";

import { useEffect, useState } from "react";
import { hasPicture } from "../core/storage/pictures.helper.ts";
import { usePictureStore } from "../state/picture.state.ts";
import { useProjectStore } from "../state/project.state.ts";



/**
 * @description
 * Tell whether the browser keeps a picture of the user's own for the project being edited, also while the project shows another one.
 * It is known before anything is clicked: Safari opens a dialog for files in the very click that asks for it alone, and not once something was looked up.
 *
 * @returns True once it is known to, false otherwise
 */
export function useOwnPicture(): boolean {
  const id = useProjectStore(state => state.id);
  // Whatever changes what is kept for the project shows another picture too.
  const picture = usePictureStore(state => state.picture);
  const [owner, setOwner] = useState<TNullable<string>>(null);

  useEffect(() => {
    let isLeft = false;

    void hasPicture(id).then(isKept => !isLeft && setOwner(isKept ? id : null));

    return () => {
      isLeft = true;
    };
  }, [id, picture]);

  return owner === id;
}
