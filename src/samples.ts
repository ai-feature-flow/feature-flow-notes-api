import type { NoteStore } from "./store.ts";

const samples = [
  "Water the plants",
  "Book the dentist",
  "Ideas for the weekend: a walk by the river, or the new museum",
  "Buy milk, bread and coffee",
];

/** Puts a few notes in a store that has none. */
export function addSamples(store: NoteStore): void {
  if (store.all().length > 0) return;
  for (const text of samples) store.add(text);
}
