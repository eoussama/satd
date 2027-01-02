import type { TNullable } from "@eoussama/core";
import type { RefObject } from "react";

import type { IProject } from "../core/types/project.type.ts";
import type { IProjectSummary } from "../core/types/storage.type.ts";

import { useEffect, useRef, useState } from "react";
import { readProject } from "../core/storage/projects.helper.ts";
import { onceNear } from "../core/utils/near.ts";



/**
 * @description
 * Read a project the browser keeps, for a picture of it, once what shows it comes near what shows of the page, and again once it is kept anew.
 * One that cannot be read shows as nothing, and is not said: that is for whoever opens it.
 *
 * @param summary - What the lists show of the project
 * @returns The ref to give what shows it, and the project, or null while it is not read
 */
export function useKeptProject<T extends Element>(summary: IProjectSummary): readonly [ref: RefObject<T | null>, project: TNullable<IProject>] {
  const { id, updatedAt } = summary;
  const ref = useRef<T>(null);
  const [project, setProject] = useState<TNullable<IProject>>(null);

  useEffect(() => {
    let isWanted = true;

    if (ref.current === null) {
      return;
    }

    const stop = onceNear(ref.current, () => void readProject(id).then(([, kept]) => {
      if (isWanted) {
        setProject(kept?.project ?? null);
      }
    }));

    return () => {
      isWanted = false;
      stop();
    };
  }, [id, updatedAt]);

  return [ref, project];
}
