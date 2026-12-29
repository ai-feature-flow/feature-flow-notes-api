import type { FastifyInstance } from "fastify";
import { afterEach, beforeEach, expect, test } from "vitest";
import { buildApp } from "../src/app.ts";
import { NoteStore } from "../src/store.ts";

let store: NoteStore;
let app: FastifyInstance;

beforeEach(() => {
  store = new NoteStore(":memory:");
  app = buildApp(store);
});

afterEach(async () => {
  await app.close();
  store.close();
});

test("health answers ok", async () => {
  const response = await app.inject("/health");
  expect(response.statusCode).toBe(200);
  expect(response.json()).toEqual({ ok: true });
});

test("a new note is returned, not done, and then listed", async () => {
  const created = await app.inject({ method: "POST", url: "/notes", payload: { text: "Buy milk" } });
  expect(created.statusCode).toBe(201);
  expect(created.json()).toMatchObject({ id: 1, text: "Buy milk", done: false });
  expect(Date.parse(created.json().created_at)).not.toBeNaN();

  const listed = await app.inject("/notes");
  expect(listed.statusCode).toBe(200);
  expect(listed.json()).toEqual([created.json()]);
});

test("notes are listed newest first", async () => {
  store.add("first");
  store.add("second");
  const listed = await app.inject("/notes");
  expect(listed.json().map((note: { text: string }) => note.text)).toEqual(["second", "first"]);
});

test.each([{ text: "" }, { text: " \n " }, { text: 5 }, {}])("adding %j is refused", async (payload) => {
  const response = await app.inject({ method: "POST", url: "/notes", payload });
  expect(response.statusCode).toBe(400);
  expect(response.json().error).toEqual(expect.any(String));
  expect(store.all()).toEqual([]);
});

test("a note's text can be changed", async () => {
  const { id } = store.add("Buy milk");
  const response = await app.inject({ method: "PUT", url: `/notes/${id}`, payload: { text: "Buy oat milk" } });
  expect(response.statusCode).toBe(200);
  expect(response.json()).toMatchObject({ id, text: "Buy oat milk" });
  expect(store.find(id)?.text).toBe("Buy oat milk");
});

test("a note's text cannot be made blank", async () => {
  const { id } = store.add("Buy milk");
  const response = await app.inject({ method: "PUT", url: `/notes/${id}`, payload: { text: "  " } });
  expect(response.statusCode).toBe(400);
  expect(store.find(id)?.text).toBe("Buy milk");
});

test("a note can be marked done and not done", async () => {
  const { id } = store.add("Buy milk");
  for (const done of [true, false]) {
    const response = await app.inject({ method: "PUT", url: `/notes/${id}/done`, payload: { done } });
    expect(response.statusCode).toBe(200);
    expect(response.json().done).toBe(done);
    expect(store.find(id)?.done).toBe(done);
  }
});

test("done must be true or false", async () => {
  const { id } = store.add("Buy milk");
  const response = await app.inject({ method: "PUT", url: `/notes/${id}/done`, payload: { done: "yes" } });
  expect(response.statusCode).toBe(400);
});

test.each([
  { url: "/notes/99", payload: { text: "x" } },
  { url: "/notes/99/done", payload: { done: true } },
])("an unknown note answers 404 at $url", async ({ url, payload }) => {
  const response = await app.inject({ method: "PUT", url, payload });
  expect(response.statusCode).toBe(404);
  expect(response.json()).toEqual({ error: "no such note" });
});
