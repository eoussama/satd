import type { TNullable } from "@eoussama/core";
import type { IDisplayList, IRectangle, TRun } from "@satd/layout";
import type { IFrameState, ISkip } from "@satd/raster";

import type { IBlock, IEncoding, IFrame, IFrameWriter, IPainting, IPaintingChange, ITexture, ITextureTable, IWrittenRun } from "../types/index.ts";

import { isDefined, isNil } from "@eoussama/core";
import { countCommands, getRuns } from "@satd/layout";
import { DEFAULT_FRAME_STATE } from "@satd/raster";

import { BLOCK_GROWTH, BLOCK_QUADS, BLOCK_SPARE, MODE_OFFSET, QUAD_BYTES, WHOLE_RUNS } from "../consts/index.ts";
import { findTexture, followRuns, getRunMode } from "./card-state.helper.ts";
import { addArea } from "./damage.helper.ts";
import { toSkips, writeRun } from "./encode.helper.ts";
import { closeBatch, createFrame, openWriter, reserveQuads, takeUnit } from "./frame.helper.ts";
import { assignGroups, cutByWeight, matchItems } from "./match.helper.ts";



/**
 * @description
 * A run of a display list as it is to be painted, before it is written
 */
interface IPlannedRun {

  /**
   * @description
   * The run
   */
  readonly run: TRun;

  /**
   * @description
   * The texture it reads, as findTexture tells it
   */
  readonly texture: TNullable<ITexture> | undefined;

  /**
   * @description
   * How it reads it and is blended, as getRunMode tells it
   */
  readonly mode: number;

  /**
   * @description
   * The run as it was written the last time, when its quads are the ones to paint now, or null when they are to be written
   */
  readonly last: TNullable<IWrittenRun>;
}

/**
 * @description
 * What a painting is being brought up to
 */
interface IPaintingUpdate {

  /**
   * @description
   * How many pixels wide the screen is
   */
  readonly width: number;

  /**
   * @description
   * How many pixels tall the screen is
   */
  readonly height: number;

  /**
   * @description
   * The parts of the screen that change, as far as they are known, or null when nobody looks for them
   */
  readonly areas: TNullable<Array<IRectangle>>;

  /**
   * @description
   * Buffers that hold nothing anybody needs
   */
  spare: IFrame;
}

/**
 * @description
 * Make the painting of a screen nothing was painted on
 *
 * @returns The painting, which has no block
 */
export function createPainting(): IPainting {
  return { blocks: [], runs: [], target: null, clear: 0 };
}

/**
 * @description
 * Add the pixels a run covers, as it was written, to the parts of the screen that change
 *
 * @param areas - The parts, which are written over, or null when nobody looks for them
 * @param written - The run
 */
function addWritten(areas: TNullable<Array<IRectangle>>, written: IWrittenRun): void {
  if (isDefined(areas) && isDefined(written.area)) {
    addArea(areas, written.area);
  }
}

/**
 * @description
 * Write a run into the buffers of a block
 *
 * @param writer - The buffers, and how far they are written
 * @param planned - The run
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @returns The run, as it is written
 */
function writePlanned(writer: IFrameWriter, planned: IPlannedRun, width: number, height: number): IWrittenRun {
  const { run, texture, mode } = planned;
  const first = writer.quads;

  Object.assign(writer, { left: Infinity, top: Infinity, right: -Infinity, bottom: -Infinity });

  if (texture !== undefined) {
    writeRun(writer, run, texture, mode, width, height);
  }

  const { quads, left, top, right, bottom } = writer;

  return {
    run,
    texture,
    mode,
    area: quads > first ? { left, top, right, bottom } : null,
    unit: isNil(texture) || quads === first ? 0 : takeUnit(writer, texture),
    first,
    count: quads - first,
  };
}

/**
 * @description
 * Copy the quads of a run that was written before into the buffers of a block. They are the same but for the texture unit,
 * which is another one where the draw call reads other textures than the one they were drawn in.
 *
 * @param writer - The buffers, and how far they are written
 * @param last - The run, as it was written before
 * @param from - The buffers it was written into
 * @returns The run, as it is written now, which is the very same when its quads are where they were
 */
function copyWritten(writer: IFrameWriter, last: IWrittenRun, from: IFrame): IWrittenRun {
  const first = writer.quads;

  if (last.count === 0) {
    return first === last.first ? last : { ...last, first };
  }

  const unit = isNil(last.texture) ? 0 : takeUnit(writer, last.texture);

  reserveQuads(writer.frame, first + last.count);

  const { bytes } = writer.frame;

  bytes.set(from.bytes.subarray(last.first * QUAD_BYTES, (last.first + last.count) * QUAD_BYTES), first * QUAD_BYTES);
  writer.quads += last.count;

  if (unit === last.unit) {
    return first === last.first ? last : { ...last, first };
  }

  for (let quad = first; quad < writer.quads; quad++) {
    bytes[quad * QUAD_BYTES + MODE_OFFSET] = unit;
  }

  return { ...last, first, unit };
}

/**
 * @description
 * Write the runs of a block, those that were written before by copying their quads
 *
 * @param update - What the painting is brought up to, whose parts that change are added to
 * @param planned - The runs
 * @param frame - The buffers to write into
 * @param from - The buffers the runs were written into before, which are others than those unless none is copied
 * @returns The block. The quads that are not where they were in the buffers they were copied from are marked as stale.
 */
function writeBlock(update: IPaintingUpdate, planned: ReadonlyArray<IPlannedRun>, frame: IFrame, from: IFrame): IBlock {
  const { width, height, areas } = update;
  const writer = openWriter(frame);
  let staleFrom = Infinity;
  let staleTo = 0;

  const runs = planned.map((plan) => {
    const written = isDefined(plan.last) ? copyWritten(writer, plan.last, from) : writePlanned(writer, plan, width, height);

    if (written !== plan.last && written.count > 0) {
      staleFrom = Math.min(staleFrom, written.first);
      staleTo = written.first + written.count;
    }

    if (isNil(plan.last)) {
      addWritten(areas, written);
    }

    return written;
  });

  closeBatch(writer);

  return { runs, frame, quads: writer.quads, batches: writer.batches, staleFrom, staleTo, store: null };
}

/**
 * @description
 * Count the commands of some runs, which is about how many quads they take
 *
 * @param planned - The runs
 * @returns How many commands they stand for
 */
function weighRuns(planned: ReadonlyArray<IPlannedRun>): number {
  return planned.reduce((sum, { run }) => sum + countCommands(run), 0);
}

/**
 * @description
 * Cut runs into blocks of about the same size, and write each
 *
 * @param update - What the painting is brought up to
 * @param planned - The runs, in the order they are painted
 * @param from - The buffers those of them that are copied were written into before
 * @returns The blocks, of which the graphics card has nothing yet
 */
function cutBlocks(update: IPaintingUpdate, planned: ReadonlyArray<IPlannedRun>, from: IFrame): Array<IBlock> {
  const ends = cutByWeight(planned.map(({ run }) => countCommands(run)), BLOCK_QUADS);

  return ends.map((end, index) => {
    const own = planned.slice(ends[index - 1] ?? 0, end);
    const block = writeBlock(update, own, createFrame(weighRuns(own)), from);

    return { ...block, staleFrom: 0, staleTo: block.quads };
  });
}

/**
 * @description
 * Write the runs of a block that are others now in place of the ones they are for, and leave the quads of the rest alone.
 * It is what a drag comes to nearly always: what is moved has as many quads as it had, and reads the texture it read.
 * Each of the others is written into spare buffers first, since how many quads it takes is only known then.
 *
 * @param update - What the painting is brought up to, whose parts that change are added to
 * @param block - The block, which is written over
 * @param planned - The runs it is to have
 * @returns True if it has them now, false if they do not fit in place of the ones it has, which it still has then
 */
function patchBlock(update: IPaintingUpdate, block: IBlock, planned: ReadonlyArray<IPlannedRun>): boolean {
  const writer = openWriter(update.spare);
  const patches: Array<readonly [index: number, from: number, written: IWrittenRun]> = [];

  if (planned.length !== block.runs.length) {
    return false;
  }

  for (const [index, plan] of planned.entries()) {
    const old = block.runs[index];

    if (isDefined(old) && plan.last === null && old.texture === plan.texture) {
      const written = writePlanned(writer, plan, update.width, update.height);

      if (written.count !== old.count) {
        return false;
      }

      patches.push([index, written.first, { ...written, first: old.first, unit: old.unit }]);
    }
    else if (plan.last !== old) {
      return false;
    }
  }

  const { frame: { bytes } } = block;
  const runs = [...block.runs];

  block.staleFrom = Infinity;
  block.staleTo = 0;

  for (const [index, from, written] of patches) {
    const { first, count, unit } = written;

    bytes.set(writer.frame.bytes.subarray(from * QUAD_BYTES, (from + count) * QUAD_BYTES), first * QUAD_BYTES);

    for (let quad = first; quad < first + count; quad++) {
      bytes[quad * QUAD_BYTES + MODE_OFFSET] = unit;
    }

    if (count > 0) {
      block.staleFrom = Math.min(block.staleFrom, first);
      block.staleTo = first + count;
    }

    runs[index] = written;
    addWritten(update.areas, written);
  }

  block.runs = runs;

  return true;
}

/**
 * @description
 * Give a block the runs it is to have. Runs that are more than a block holds are cut into several.
 *
 * @param update - What the painting is brought up to
 * @param block - The block, which is written over
 * @param planned - The runs, which are at least one
 * @returns The block, with the ones that were cut off it
 */
function updateBlock(update: IPaintingUpdate, block: IBlock, planned: ReadonlyArray<IPlannedRun>): Array<IBlock> {
  if (patchBlock(update, block, planned)) {
    return [block];
  }

  const { frame, store } = block;
  const isFull = weighRuns(planned) > BLOCK_QUADS * BLOCK_GROWTH;
  const end = isFull ? cutByWeight(planned.map(({ run }) => countCommands(run)), BLOCK_QUADS)[0] : planned.length;
  const others = isFull ? cutBlocks(update, planned.slice(end), frame) : [];
  const own = planned.slice(0, end);

  // Quads that are copied are copied into other buffers than they lie in, and those are spare then.
  if (own.some(plan => isDefined(plan.last))) {
    Object.assign(block, writeBlock(update, own, update.spare, frame), { store });
    update.spare = frame;
  }
  else {
    Object.assign(block, writeBlock(update, own, frame, frame), { store });
  }

  return [block, ...others];
}

/**
 * @description
 * Bring a painting up to another display list. A run that was painted the last time, from the same texture and under
 * the same settings of the graphics card, keeps its quads. Only the others are written, and only their blocks change.
 * What comes out paints what encodeDisplayList writes for the list, quad by quad.
 *
 * @param painting - The painting, which is written over
 * @param spare - Buffers a block that changes is written into, while its quads are copied from the ones it had
 * @param list - The display list of the screen, laid out at the size of the screen
 * @param textures - The textures the graphics card holds
 * @param width - How many pixels wide the screen is
 * @param height - How many pixels tall the screen is
 * @param state - What the game's own drawing leaves set when the TextDraws start. A frame that shows the HUD if not given.
 * @returns What became of the painting, with the buffers that are spare now
 */
export function updatePainting(painting: IPainting, spare: IFrame, list: IDisplayList, textures: ITextureTable, width: number, height: number, state: IFrameState = DEFAULT_FRAME_STATE): IPaintingChange {
  const runs = getRuns(list);

  // Blocks many runs were taken out of are small, and what they paint is written anew as fewer once there are too many.
  // Their commands are counted, as they are where a list is cut: texts whose sheet is not there have blocks without a quad.
  const commands = painting.runs.reduce((sum, run) => sum + countCommands(run), 0);
  const isScattered = painting.blocks.length > BLOCK_SPARE + commands * BLOCK_GROWTH / BLOCK_QUADS;
  const before = isScattered ? [] : painting.blocks;
  const written = before.flatMap(block => block.runs);
  const matches = matchItems(isScattered ? [] : painting.runs, runs);
  const groups = assignGroups(matches, before.map(block => block.runs.length));
  const planned: Array<IPlannedRun> = [];
  const isKept = new Uint8Array(written.length);
  let kept = 0;

  followRuns(list, state, (run, index, _, card) => {
    const texture = findTexture(run, textures);
    const mode = texture === undefined ? 0 : getRunMode(run, card, texture);
    const match = matches[index] ?? -1;
    const last = written[match];

    if (isDefined(last) && last.texture === texture && last.mode === mode) {
      isKept[match] = 1;
      kept++;
      planned.push({ run, texture, mode, last });
    }
    else {
      planned.push({ run, texture, mode, last: null });
    }
  });

  // What is gone leaves the pixels it covered. What is new is added as it is written.
  const isWhole = isScattered || written.length + runs.length - 2 * kept > WHOLE_RUNS;
  const update: IPaintingUpdate = { width, height, areas: isWhole ? null : [], spare };
  const dropped: Array<IBlock> = isScattered ? [...painting.blocks] : [];
  const blocks: Array<IBlock> = [];
  let from = 0;

  for (const [index, run] of written.entries()) {
    if (isKept[index] === 0) {
      addWritten(update.areas, run);
    }
  }

  for (const [group, block] of before.entries()) {
    let to = from;

    while (to < runs.length && groups[to] === group) {
      to++;
    }

    if (to === from) {
      dropped.push(block);
    }
    else {
      blocks.push(...updateBlock(update, block, planned.slice(from, to)));
    }

    from = to;
  }

  painting.blocks = before.length === 0 ? cutBlocks(update, planned, spare) : blocks;
  painting.runs = runs;

  return { areas: update.areas, dropped, spare: update.spare };
}

/**
 * @description
 * List the commands of a display list that are not painted because no texture is held under the name they use
 *
 * @param runs - The runs of the list, as they were written
 * @returns An entry for each of the commands, in the order of the list
 */
function listSkips(runs: ReadonlyArray<IWrittenRun>): Array<ISkip> {
  const skipped: Array<ISkip> = [];
  let place = 0;

  for (const { run, texture } of runs) {
    if (texture === undefined) {
      skipped.push(...toSkips(run, place));
    }

    place += countCommands(run);
  }

  return skipped;
}

/**
 * @description
 * Tell what a painting comes to
 *
 * @param painting - The painting
 * @returns How many quads and draw calls the whole of it takes, and what is not painted of it for want of a texture.
 * The commands that are not painted are listed once somebody reads the list: a font sheet that is not there takes every glyph along.
 */
export function describePainting(painting: IPainting): IEncoding {
  const runs = painting.blocks.flatMap(block => block.runs);
  const unpainted = new Set<string>();
  let skipped: TNullable<ReadonlyArray<ISkip>> = null;

  for (const { run, texture } of runs) {
    if (texture === undefined) {
      unpainted.add(run.textdrawId);
    }
  }

  return {
    quads: painting.blocks.reduce((sum, block) => sum + block.quads, 0),
    batches: painting.blocks.reduce((sum, block) => sum + block.batches, 0),
    unpainted,
    get skipped(): ReadonlyArray<ISkip> {
      skipped ??= listSkips(runs);

      return skipped;
    },
  };
}
