import type { TNullable } from "@eoussama/core";

import type { INewPicture } from "../core/types/picture.type.ts";

import { useEffect, useState } from "react";
import { NEW_PICTURE_ID } from "../core/consts/background.const.ts";
import { readPicture } from "../core/storage/pictures.helper.ts";
import { useNewPictureStore } from "../state/new-picture.state.ts";



/**
 * @description
 * Tell which picture of the user's own new projects are laid over, whether they are now or lie over something else.
 * It is known before anything is clicked: Safari opens a dialog for files in the very click that asks for it alone, and not once something was looked up.
 *
 * @returns The picture, null where the browser has none, or undefined until that is known
 */
export function useNewPicture(): TNullable<INewPicture> | undefined {
  const turn = useNewPictureStore(state => state.turn);
  const [picture, setPicture] = useState<TNullable<INewPicture>>();

  useEffect(() => {
    let url: TNullable<string> = null;
    let isLeft = false;

    void readPicture(NEW_PICTURE_ID).then(([, record]) => {
      if (!isLeft) {
        url = record === null ? null : URL.createObjectURL(new Blob([record.bytes], { type: record.type }));
        setPicture(record === null || url === null ? null : { name: record.name, url });
      }
    });

    return () => {
      isLeft = true;

      if (url !== null) {
        URL.revokeObjectURL(url);
      }
    };
  }, [turn]);

  return picture;
}
