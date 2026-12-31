import { expect, it } from "vitest";
import * as old from "/home/user/wt-app13/apps/editor/src/core/project/content.helper.ts";
import * as fixtures from "/home/user/wt-app13/packages/dsl/test/fixtures/random.fixture.ts";
import * as now from "./core/project/content.helper.ts";
import * as oldSnap from "/home/user/wt-app13/apps/editor/src/core/project/snapshot.helper.ts";
import { putPiece } from "./test/pieces.ts";
import { nest } from "./test/groups.ts";

it("writes byte for byte as 0.2.0", () => {
  const base = oldSnap.snapshotProject();
  let copies = 0;
  for (let seed = 1; seed <= 400; seed++) {
    const random = (fixtures as any).createRandom(seed);
    const document = (fixtures as any).randomDocument(random);
    if (document.groups.some((g: any) => g.copy)) copies++;
    const project = { ...base, document } as any;
    const text = old.serializeFile(project, "abc");
    expect(now.serializeFile(project, "abc")).toBe(text);
    expect(now.hashContent(project)).toBe(old.hashContent(project));
    const [error, read] = now.parseFile(text);
    if (error === null) {
      expect(now.serializeFile(read!.project, "abc")).toBe(old.serializeFile(old.parseFile(text)[1]!.project, "abc"));
      expect(now.hashContent(read!.project)).toBe(old.hashContent(old.parseFile(text)[1]!.project));
    } else { expect(old.parseFile(text)[0]).not.toBeNull(); }
  }
  console.log("documents with copies", copies);
  // The old editor reads what the new one writes with something ready-made, as a plain group.
  const project = { ...base, document: putPiece(nest("a"), "radial") } as any;
  const [error, read] = old.parseFile(now.serializeFile(project, "abc"));
  expect(error).toBeNull();
  expect(read!.project.document.groups).toEqual([{ id: "radial", name: "radial", group: null }]);
  expect(read!.project.document.textdraws).toEqual(project.document.textdraws.map(({ part, own, ...rest }: any) => rest));
});
