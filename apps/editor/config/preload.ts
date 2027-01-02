import type { Plugin } from "vite";

import { invariant } from "@eoussama/core";
import { STORAGE_PREFIX } from "../src/core/consts/storage-prefix.const.ts";
import { PROJECT_STORAGE_KEY, TABS_STORAGE_KEY } from "../src/core/consts/storage.const.ts";
import { TEXTS_FILE } from "../src/core/consts/worker.const.ts";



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

  /**
   * @description
   * The file of the sources it stands for, where others load it by that
   */
  readonly facadeModuleId?: string | null;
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
 * What it waits for where the start page shows, which has none of what a project has
 */
export const START_FILES: ReadonlyArray<string> = [
  "components/start/start-templates/StartTemplates.tsx",
  "core/announce/watch.helper.ts",
];

/**
 * @description
 * What it waits for on the very first use, which is what asks how it is to start
 */
export const FIRST_FILES: ReadonlyArray<string> = ["components/setup/setup-view/SetupView.tsx"];

/**
 * @description
 * What the address of a page that opens the screen of a link ends with starts with, which is LINK_MARK of @satd/link. That package speaks, and a build has no language yet.
 */
export const LINK_START = "#screen=";

/**
 * @description
 * The file the page runs: it loads a language, and then the editor
 */
const PAGE_FILE = "main.tsx";

/**
 * @description
 * The file it loads the editor by
 */
const EDITOR_FILE = "editor.tsx";

/**
 * @description
 * What the page runs a file of the build with
 */
const SCRIPT = /[ \t]*<script type="module" crossorigin src="\.\/([^"]+)"><\/script>\n/g;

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
 * Find the file of a build that has a file of the sources
 *
 * @param file - The file of the sources, relative to their folder
 * @param chunks - The chunks of the build
 * @returns The file of the build. Where it has none that stops it: the lists above are to be put right then.
 */
function findChunk(file: string, chunks: TChunks): string {
  const chunk = Object.keys(chunks).find(name => chunks[name]?.moduleIds.some(id => id.endsWith(`/src/${file}`)) === true);

  invariant(chunk, `The editor waits for ${file} before it shows, and no file of the build has it`);

  return chunk;
}

/**
 * @description
 * List the files of a build some parts of the editor need beside others
 *
 * @param files - What makes the parts, each relative to the folder of the sources
 * @param chunks - The chunks of the build
 * @param there - What the others are made of, which need no asking for
 * @returns The files
 */
export function listNeeded(files: ReadonlyArray<string>, chunks: TChunks, there: ReadonlyArray<string>): Array<string> {
  const collected = new Set<string>();
  const needed = new Set<string>();

  there.forEach(file => collect(findChunk(file, chunks), chunks, collected));
  files.forEach(file => collect(findChunk(file, chunks), chunks, needed));

  return Array.from(needed).filter(file => !collected.has(file));
}

/**
 * @description
 * Write the script by which the page asks for the parts the editor waits for before it shows, along with the editor and not once that runs:
 * on a slow line each thing that is only asked for after another has come is waited for twice. Which parts those are goes by whether the editor was in this browser before,
 * as isSetupDue of core/setup/setup.helper.ts tells it, and by whether the tab that was on last had the start page, as restoreSession of core/project/session.helper.ts brings it back.
 * A browser that does not say what it keeps is asked for nothing ahead.
 *
 * @param shown - The files for a browser that shows a project
 * @param start - The files for one that shows the start page
 * @param first - The files for one the editor was never in
 * @param texts - The file of each language, by its tag. The page is marked with the language it is most likely to speak by then.
 * @returns The script, as it stands in the page
 */
export function writePreload(shown: ReadonlyArray<string>, start: ReadonlyArray<string>, first: ReadonlyArray<string>, texts: Readonly<Record<string, string>>): string {
  const [project, page, never] = [shown, start, first].map(files => JSON.stringify(files.map(file => `./${file}`)));

  return `<script>
      try {
        const texts = ${JSON.stringify(texts)};
        const { lang } = document.documentElement;

        const read = key => JSON.parse(sessionStorage.getItem(key) ?? localStorage.getItem(key) ?? "null");
        const isKnown = Object.keys(localStorage).some(key => key.startsWith(${JSON.stringify(STORAGE_PREFIX)}));
        const id = read(${JSON.stringify(PROJECT_STORAGE_KEY)});
        const { tabs = [] } = read(${JSON.stringify(TABS_STORAGE_KEY)}) ?? {};
        const isStart = !location.hash.startsWith(${JSON.stringify(LINK_START)}) && (tabs.length === 0 || tabs.some(tab => tab.id === id && tab.isStart === true));

        for (const file of (isKnown ? isStart ? ${page} : ${project} : ${never}).concat(texts[lang] ?? texts[Object.keys(texts).find(tag => tag.split("-")[0] === lang.split("-")[0]) ?? "en"])) {
          document.head.append(Object.assign(document.createElement("link"), { rel: "modulepreload", crossOrigin: "", href: file }));
        }
      }
      catch {}
    </script>
    `;
}

/**
 * @description
 * A Vite plugin that has the page of a build ask for the editor as the page loads, and along with it for the language it is to speak
 * and the parts of it that are to be there as it shows.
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
      handler(html, { bundle = {} }) {
        const chunks = Object.fromEntries(Object.entries(bundle).flatMap(([file, output]) => output.type === "chunk" ? [[file, output]] : []));
        const page = findChunk(PAGE_FILE, chunks);
        const start = Array.from(collect(findChunk(EDITOR_FILE, chunks), chunks, new Set(Object.keys(chunks).filter(file => chunks[file]?.facadeModuleId?.endsWith(`/src/${EDITOR_FILE}`))))).filter(file => file !== page);
        const texts = Object.fromEntries(Object.keys(chunks).flatMap((file) => {
          const [, language] = TEXTS_FILE.exec(file) ?? [];

          return language === undefined ? [] : [[language, `./${file}`]];
        }));
        const links = start.map(file => `    <link rel="modulepreload" crossorigin href="./${file}">\n`).join("");
        const script = writePreload(listNeeded(SHOWN_FILES, chunks, [PAGE_FILE, EDITOR_FILE]), listNeeded(START_FILES, chunks, [PAGE_FILE, EDITOR_FILE]), listNeeded(FIRST_FILES, chunks, [PAGE_FILE, EDITOR_FILE]), texts);

        // The build counts the editor as something the page starts with, and has the page run it. It is only asked for here: main.tsx runs it once it can speak.
        return html.replace(SCRIPT, (run, file) => file === page ? `    ${script}${links}${run}` : "");
      },
    },
  };
}
