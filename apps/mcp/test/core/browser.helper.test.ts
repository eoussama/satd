import { chmod, mkdtemp, writeFile } from "node:fs/promises";
import { platform, tmpdir } from "node:os";
import { join } from "node:path";
import process from "node:process";
import { afterEach, describe, expect, it, vi } from "vitest";
import { openInBrowser } from "../../src/core/browser.helper.ts";



/**
 * @description
 * Have something else open links on this computer
 *
 * @param script - What it does
 * @returns A promise that settles once it does
 */
async function standIn(script: string): Promise<void> {
  const folder = await mkdtemp(join(tmpdir(), "satd-test-"));

  for (const name of ["xdg-open", "open"]) {
    await writeFile(join(folder, name), `#!/bin/sh\n${script}\n`);
    await chmod(join(folder, name), 0o755);
  }

  vi.stubEnv("PATH", `${folder}:${process.env.PATH ?? ""}`);
}

describe.skipIf(platform() === "win32")("openInBrowser", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("should tell whether the system opened it", async () => {
    await standIn("test -s \"$1\"");
    await expect(openInBrowser("https://satd.ouss.es/#screen=1a")).resolves.toBe(true);

    await standIn("exit 3");
    await expect(openInBrowser("https://satd.ouss.es/#screen=1a")).resolves.toBe(false);

    vi.stubEnv("PATH", "/nowhere");
    await expect(openInBrowser("https://satd.ouss.es/#screen=1a")).resolves.toBe(false);
  });

  it("should not wait for the browser to be closed where the system runs it itself", async () => {
    await standIn("sleep 5");

    const begun = performance.now();

    await expect(openInBrowser("https://satd.ouss.es/#screen=1a", 200)).resolves.toBe(true);
    expect(performance.now() - begun).toBeLessThan(3000);
  });
});
