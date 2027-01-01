import type { Plugin } from "vite";

import { invariant } from "@eoussama/core";
import { STORAGE_PREFIX } from "../src/core/consts/storage-prefix.const.ts";



/**
 * @description
 * The chunks of a build by their files, as far as they are looked at here
 */
export type TChunks = Readonly<Record<string, {

  /**
   * @description
   * The chunks it cannot do without
   */
  readonly imports: ReadonlyArray<string>;

  /**
   * @description
   * The files it is made of
   */
  readonly moduleIds: ReadonlyArray<string>;
}>>;

/**
 * @description
 * What the editor waits for before it shows, in a browser it was in before: what makes the parts that listShown of core/app/start.helper.ts has there in any case
 */
export const SHOWN_FILES: ReadonlyArray<string> = [
  "components/issues/issue-list/IssueList.tsx",
  "components/properties/selection-properties/SelectionProperties.tsx",
  "core/announce/watch.helper.ts",
  "core/issues/validation.helper.ts",
];

/**
 * @description
 * What it waits for on the very first use, which is what asks how it is to start
 */
export const FIRST_FILES: ReadonlyArray<string> = ["components/setup/setup-view/SetupView.tsx"];

/**
 * @description
 * What the page starts the editor with, which the script of this file is written before
 */
const START = "<script type=\"module\"";

/**
 * @description
 * Collect a chunk and every chunk it cannot do without
 *
 * @param file - The file of the chunk
 * @param chunks - The chunks of the build
 * @param known - The files that were collected, which this adds to
 * @returns The files that were collected
 */
function collect(file: string, chunks: TChunks, known: Set<string>): Set<string> {
  if (!known.has(file)) {
    known.add(file);
    chunks[file]?.imports.forEach(next => collect(next, chunks, known));
  }

  return known;
}

/**
 * @description
 * List the files of a build some parts of the editor need beside what it starts with
 *
 * @param files - What makes the parts, each relative to the folder of the sources
 * @param chunks - The chunks of the build
 * @param entry - The file the editor starts with
 * @returns The files. One of a part that is not in the build stops it: the lists above are to be put right then.
 */
export function listNeeded(files: ReadonlyArray<string>, chunks: TChunks, entry: string): Array<string> {
  const there = collect(entry, chunks, new Set());
  const needed = new Set<string>();

  for (const file of files) {
    const chunk = Object.keys(chunks).find(name => chunks[name]?.moduleIds.some(id => id.endsWith(`/src/${file}`)) === true);

    invariant(chunk, `The editor waits for ${file} before it shows, and no file of the build has it`);
    collect(chunk, chunks, needed);
  }

  return Array.from(needed).filter(file => !there.has(file));
}

/**
 * @description
 * Write the script by which the page asks for the parts the editor waits for before it shows, along with the editor and not once that runs:
 * on a slow line each thing that is only asked for after another has come is waited for twice. Which parts those are goes by whether the editor was in this browser before,
 * as isSetupDue of core/setup/setup.helper.ts tells it. A browser that does not say what it keeps is asked for nothing ahead.
 *
 * @param shown - The files for a browser the editor was in before
 * @param first - The files for one it was never in
 * @returns The script, as it stands in the page
 */
export function writePreload(shown: ReadonlyArray<string>, first: ReadonlyArray<string>): string {
  const [before, never] = [shown, first].map(files => JSON.stringify(files.map(file => `./${file}`)));

  return `<script>
      try {
        for (const file of Object.keys(localStorage).some(key => key.startsWith(${JSON.stringify(STORAGE_PREFIX)})) ? ${before} : ${never}) {
          document.head.append(Object.assign(document.createElement("link"), { rel: "modulepreload", crossOrigin: "", href: file }));
        }
      }
      catch {}
    </script>
    `;
}

/**
 * @description
 * A Vite plugin that has the page of a build ask for the parts of the editor that are to be there as it shows, along with the editor itself.
 * The development server has none of it, where nothing is far away.
 *
 * @returns The plugin
 */
export function preload(): Plugin {
  return {
    name: "satd:preload",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, { bundle = {}, chunk }) {
        const chunks = Object.fromEntries(Object.entries(bundle).flatMap(([file, output]) => output.type === "chunk" ? [[file, output]] : []));

        invariant(chunk, "The page of the build starts no editor");

        return html.replace(START, () => `${writePreload(listNeeded(SHOWN_FILES, chunks, chunk.fileName), listNeeded(FIRST_FILES, chunks, chunk.fileName))}${START}`);
      },
    },
  };
}
