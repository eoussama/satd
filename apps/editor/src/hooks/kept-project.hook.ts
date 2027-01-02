import type { TNullable } from "@eoussama/core";
import type { IProject } from "../core/types/project.type.ts";
import type { IProjectSummary } from "../core/types/storage.type.ts";

import { useEffect, useState } from "react";
import { readProject } from "../core/storage/projects.helper.ts";



/**
 * @description
 * Read a project the browser keeps, for a picture of it, and again once it is kept anew. One that cannot be read shows as nothing, and is not said:
 * that is for whoever opens it.
 *
 * @param summary - What the lists show of the project
 * @returns The project, or null while it is not read
 */
export function useKeptProject(summary: IProjectSummary): TNullable<IProject> {
  const { id, updatedAt } = summary;
  const [project, setProject] = useState<TNullable<IProject>>(null);

  useEffect(() => {
    let isWanted = true;

    void readProject(id).then(([, kept]) => {
      if (isWanted) {
        setProject(kept?.project ?? null);
      }
    });

    return () => {
      isWanted = false;
    };
  }, [id, updatedAt]);

  return project;
}
