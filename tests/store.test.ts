import { mkdtempSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { expect, test } from "vitest";
import { addSamples } from "../src/samples.ts";
import { NoteStore } from "../src/store.ts";

test("notes are still there when the file is opened again", () => {
  const folder = mkdtempSync(join(tmpdir(), "notes-"));
  try {
    const path = join(folder, "data", "notes.db");
    const first = new NoteStore(path);
    const note = first.add("Buy milk");
    first.close();

    const second = new NoteStore(path);
    expect(second.all()).toEqual([note]);
    second.close();
  } finally {
    rmSync(folder, { recursive: true });
  }
});

test("samples go only into a store with no notes", () => {
  const store = new NoteStore(":memory:");
  addSamples(store);
  const count = store.all().length;
  expect(count).toBeGreaterThan(0);
  addSamples(store);
  expect(store.all()).toHaveLength(count);
  store.close();
});
