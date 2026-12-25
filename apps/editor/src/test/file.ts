import type { TNullable } from "@eoussama/core";

import type { IProjectFile } from "../core/types/project.type.ts";

import { readProjectMark } from "../core/project/mark.helper.ts";



/**
 * @description
 * Make the file of the project being edited for a test: one that has the project as it is now, where the browser gives
 * no way to write back to it
 *
 * @param init - What of the file is otherwise
 * @returns The file, to tie the project to
 */
export function createProjectFile(init: Partial<IProjectFile> = {}): IProjectFile {
  return { name: "hud.satd.json", handle: null, modifiedAt: 0, text: "", content: "", mark: readProjectMark(), left: null, ...init };
}

/**
 * @description
 * A stand-in for what a browser gives to write back to a file with: a file in memory that is read and written like one on a disk,
 * whose time goes up by one each time it is written
 */
export class FakeFileHandle {
  /**
   * @description
   * What a handle of a file says it is
   */
  readonly kind = "file";

  /**
   * @description
   * What the file is called
   */
  readonly name: string;

  /**
   * @description
   * What the file holds
   */
  text: string;

  /**
   * @description
   * When the file was last changed
   */
  modifiedAt = 1000;

  /**
   * @description
   * How many times the page wrote to the file
   */
  writes = 0;

  /**
   * @description
   * The error reading and writing the file fails with, or null while both work
   */
  refused: TNullable<Error> = null;

  /**
   * @description
   * Whether the page may write to the file
   */
  permission: PermissionState = "granted";

  /**
   * @description
   * What the user answers when the browser asks whether the page may write to the file
   */
  answer: PermissionState = "granted";

  /**
   * @description
   * Create a file
   *
   * @param name - What it is called
   * @param text - What it holds
   */
  constructor(name: string, text: string = "") {
    this.name = name;
    this.text = text;
  }

  /**
   * @description
   * Change the file from elsewhere, as another program does
   *
   * @param text - What it holds from now on
   */
  change(text: string): void {
    this.text = text;
    this.modifiedAt++;
  }

  /**
   * @description
   * Read the file
   *
   * @returns A promise that settles with the file, or rejects when it is refused
   */
  async getFile(): Promise<File> {
    if (this.refused !== null) {
      throw this.refused;
    }

    return new File([this.text], this.name, { lastModified: this.modifiedAt });
  }

  /**
   * @description
   * Write to the file, which changes once what writes to it is closed
   *
   * @returns A promise that settles with what writes to it, or rejects when it is refused
   */
  async createWritable(): Promise<FileSystemWritableFileStream> {
    if (this.refused !== null) {
      throw this.refused;
    }

    let written = "";

    return {
      write: async (text: string) => {
        written += text;
      },
      close: async () => {
        this.change(written);
        this.writes++;
      },
    } as unknown as FileSystemWritableFileStream;
  }

  /**
   * @description
   * Check if another handle is of this very file
   *
   * @param other - The other handle
   * @returns A promise that settles with whether it is
   */
  async isSameEntry(other: unknown): Promise<boolean> {
    return other === this;
  }

  /**
   * @description
   * Tell whether the page may write to the file, without asking
   *
   * @returns A promise that settles with whether it may
   */
  async queryPermission(): Promise<PermissionState> {
    return this.permission;
  }

  /**
   * @description
   * Ask the user whether the page may write to the file
   *
   * @returns A promise that settles with the answer
   */
  async requestPermission(): Promise<PermissionState> {
    this.permission = this.answer;

    return this.answer;
  }

  /**
   * @description
   * Give the file as the browser types it
   *
   * @returns This file
   */
  asHandle(): FileSystemFileHandle {
    return this as unknown as FileSystemFileHandle;
  }
}

/**
 * @description
 * Make what a browser tells of files that were dropped on the page
 *
 * @param files - Each file, or what the browser gives to write back to it with
 * @returns What was dropped
 */
export async function createDrop(files: ReadonlyArray<File | FakeFileHandle>): Promise<DataTransfer> {
  const dropped = await Promise.all(files.map(async file => file instanceof FakeFileHandle ? [await file.getFile(), file] as const : [file, null] as const));

  return {
    items: dropped.map(([file, handle]) => ({ kind: "file", getAsFile: () => file, getAsFileSystemHandle: async () => handle })),
    files: dropped.map(([file]) => file),
  } as unknown as DataTransfer;
}
