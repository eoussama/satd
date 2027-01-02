import { spawn } from "node:child_process";
import { rmSync } from "node:fs";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { platform, tmpdir } from "node:os";
import { delimiter, isAbsolute, join } from "node:path";
import process from "node:process";



/**
 * @description
 * How long the page that leads on is kept for the browser to read, in milliseconds
 */
const KEPT = 60_000;

/**
 * @description
 * How long what opens the browser may take to say that it cannot, in milliseconds
 */
const PATIENCE = 4000;

/**
 * @description
 * What opens a file in the browser on each system, each by its whole path. Windows looks for a program that is only named in the folder the server was started in first,
 * which is the one of a project, and that can have come from anybody.
 */
const OPENERS: Readonly<Partial<Record<NodeJS.Platform, readonly [program: string, ...given: ReadonlyArray<string>]>>> = {
  darwin: ["/usr/bin/open"],
  win32: [join(process.env.SystemRoot ?? "C:\\Windows", "System32", "rundll32.exe"), "url.dll,FileProtocolHandler"],
};

/**
 * @description
 * List the folders the system looks for programs in, without those of a project: npx puts that of the packages a project has in front of all others.
 * Where none is left they are those every system has, since without any it would look in the folder the server was started in.
 *
 * @returns The folders, as the system has them
 */
function listFolders(): string {
  const folders = (process.env.PATH ?? "").split(delimiter).filter(folder => isAbsolute(folder) && !/[\\/]node_modules[\\/]\.bin[\\/]?$/.test(folder));

  return (folders.length === 0 ? ["/usr/bin", "/bin"] : folders).join(delimiter);
}

/**
 * @description
 * Write a page that leads on to a link, in a folder only the person can read, which is gone after a minute
 *
 * @param link - The link, which is made of letters that mean nothing in a page
 * @returns A promise that settles with the path of the page
 */
async function writePage(link: string): Promise<string> {
  const folder = await mkdtemp(join(tmpdir(), "satd-"));
  const page = join(folder, "screen.html");

  await writeFile(page, `<!doctype html><meta charset="utf-8"><title>SATD</title><script>location.replace(${JSON.stringify(link).replaceAll("<", "\\u003C")})</script>`, { mode: 0o600 });
  setTimeout(() => void rm(folder, { recursive: true, force: true }), KEPT).unref();
  process.once("exit", () => rmSync(folder, { recursive: true, force: true }));

  return page;
}

/**
 * @description
 * Open a link in the browser of the person. One that holds a whole screen is longer than Windows hands what opens it, which gets a page that leads on to it.
 * The other systems take it as it is, and a browser of theirs that is shut in, as the one Ubuntu comes with, could not read such a page.
 *
 * @param link - The link
 * @param patience - How long what opens it may take to say that it cannot, in milliseconds
 * @returns A promise that settles with whether a browser was asked to open it
 */
export async function openInBrowser(link: string, patience: number = PATIENCE): Promise<boolean> {
  const isWindows = platform() === "win32";
  const [program, ...given] = OPENERS[platform()] ?? ["xdg-open"];
  const target = isWindows ? await writePage(link) : link;

  return new Promise((settle) => {
    const opener = spawn(program, [...given, target], { detached: !isWindows, stdio: "ignore", windowsHide: true, env: { ...process.env, PATH: listFolders() } });

    opener.once("error", () => settle(false));
    opener.once("exit", code => settle(code === 0));
    // Where the system has nothing better it is the browser itself, which goes on for as long as the person has it open.
    setTimeout(settle, patience, true).unref();
    opener.unref();
  });
}
