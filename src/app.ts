import Fastify, { type FastifyError, type FastifyInstance, type FastifyServerOptions } from "fastify";
import type { NoteStore } from "./store.ts";

const params = {
  type: "object",
  properties: { id: { type: "string", pattern: "^[0-9]{1,15}$" } },
  required: ["id"],
};

const textBody = {
  type: "object",
  properties: { text: { type: "string", pattern: "\\S" } },
  required: ["text"],
};

const doneBody = {
  type: "object",
  properties: { done: { type: "boolean" } },
  required: ["done"],
};

const notFound = { error: "no such note" };

/** The HTTP API over a store. An error answers `{ "error": "<reason>" }`. */
export function buildApp(store: NoteStore, options: FastifyServerOptions = {}): FastifyInstance {
  // No coercion: a body such as { "done": "yes" } is refused, not guessed at.
  const app = Fastify({ ...options, ajv: { customOptions: { coerceTypes: false } } });

  app.setErrorHandler((error: FastifyError, request, reply) => {
    const status = error.statusCode ?? 500;
    if (status >= 500) request.log.error(error);
    return reply.code(status).send({ error: status >= 500 ? "internal error" : error.message });
  });
  app.setNotFoundHandler((_request, reply) => reply.code(404).send({ error: "not found" }));

  app.get("/health", () => ({ ok: true }));

  app.get("/notes", () => store.all());

  app.post<{ Body: { text: string } }>("/notes", { schema: { body: textBody } }, (request, reply) =>
    reply.code(201).send(store.add(request.body.text)),
  );

  app.put<{ Params: { id: string }; Body: { text: string } }>(
    "/notes/:id",
    { schema: { params, body: textBody } },
    (request, reply) => {
      const note = store.setText(Number(request.params.id), request.body.text);
      return note ? reply.send(note) : reply.code(404).send(notFound);
    },
  );

  app.put<{ Params: { id: string }; Body: { done: boolean } }>(
    "/notes/:id/done",
    { schema: { params, body: doneBody } },
    (request, reply) => {
      const note = store.setDone(Number(request.params.id), request.body.done);
      return note ? reply.send(note) : reply.code(404).send(notFound);
    },
  );

  return app;
}
